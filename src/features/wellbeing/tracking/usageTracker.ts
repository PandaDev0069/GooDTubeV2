import type { Clock, MonotonicClock } from '@/platform/clock';
import { devLog } from '@/shared/logging/devLog';
import { StorageError, toStorageError } from '@/storage/storageError';

import type { TimeZoneCalendar } from '../domain/calendar';
import { MS_PER_DAY } from '../domain/localDate';
import { allocateUsage, type UsageAllocation } from '../domain/usage';
import type { UsageCheckpoint, UsageRepository } from '../repositories/usageRepository';

/**
 * Longest span between two observations of a counting interval that is still credited. Observations
 * normally come at least every checkpoint interval (5 s). A longer gap means the JavaScript thread
 * did not run (for example, the app was suspended without a lifecycle event), so nothing is known
 * about that period and it is not counted.
 */
export const MAX_OBSERVATION_GAP_MS = 30_000;

/** Closed sessions are kept this long (diagnostics only; daily totals are kept separately). */
const SESSION_RETENTION_MS = 30 * MS_PER_DAY;

/** Persisted totals kept in memory; older dates are read again when needed. */
const MAX_CACHED_DATES = 16;

export interface UsageTrackerDeps {
  /** Wall clock: decides which local date receives elapsed time. */
  readonly clock: Clock;
  /** Elapsed time. */
  readonly monotonic: MonotonicClock;
  calendar(): TimeZoneCalendar;
  /** Usage repository of the open database, or `null` while storage is not open. */
  usage(): UsageRepository | null;
  readonly maxGapMs?: number;
}

/** `write-failed`: the last attempt to save usage failed; the unsaved time is kept in memory. */
export type TrackerHealth = 'ok' | 'write-failed';

/**
 * Counts foreground Watch time (W03) independently of any screen. The access coordinator decides
 * when time counts and calls `setCounting`; the tracker measures and saves it.
 *
 * - Elapsed time comes from the monotonic clock: delayed or skipped timers do not change the
 *   result, and wall-clock changes do not add or remove time. The wall clock only decides the local
 *   date, at the end of each measured span, split at local midnight.
 * - All operations run one at a time, so start, stop, checkpoints and clearing never overlap. Each
 *   one is timed when it is called, so waiting in the queue (for example behind a write while the
 *   app is suspended) never adds time.
 * - Usage is saved as numbered checkpoints of one session per counting interval. A failed write is
 *   retried with the identical checkpoint first; the repository ignores a sequence it already
 *   stored, so a write whose outcome was unknown is never counted twice.
 * - If the process ends, time after the last saved checkpoint is lost (at most one checkpoint
 *   interval plus the write time under normal operation), and the open session is closed at its
 *   last checkpoint on the next start: unknown time is never counted.
 */
export interface UsageTracker {
  /** Prepares a newly opened database: closes sessions left open by an ended process. */
  initialize(): Promise<void>;
  /**
   * Starts or stops counting at the moment of the call (the time is read before queuing, so a
   * pending write cannot stretch the interval). Repeated calls with the same value do nothing.
   * Stopping saves.
   */
  setCounting(counting: boolean): Promise<void>;
  /** Measures the running interval and saves everything unsaved as one checkpoint. */
  flush(): Promise<void>;
  /** Saved plus unsaved usage for a local date (`YYYY-MM-DD`), including the running interval. */
  usedMs(localDate: string): Promise<number>;
  /** Deletes usage history; time counted before the call is discarded, counting continues. */
  clearUsage(): Promise<void>;
  /** Forgets all state without writing (the database was closed or deleted). */
  reset(): Promise<void>;
  isCounting(): boolean;
  health(): TrackerHealth;
  /** Counted time not yet confirmed as saved, up to the last measurement. */
  unsavedMs(): number;
}

interface OpenSession {
  readonly id: number;
  readonly startedAt: number;
  sequence: number;
}

export function createUsageTracker(deps: UsageTrackerDeps): UsageTracker {
  const maxGapMs = deps.maxGapMs ?? MAX_OBSERVATION_GAP_MS;

  let tail: Promise<unknown> = Promise.resolve();
  const serialize = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = tail.then(operation);
    tail = result.catch(() => undefined);
    return result;
  };

  let counting = false;
  /** Monotonic time up to which the running interval was measured. */
  let measuredTo: number | null = null;
  /** Fraction of a millisecond measured but not yet credited (totals are whole milliseconds). */
  let carryMs = 0;
  let countingSince = 0;
  /** Longest span between two measurements of this counting interval (development diagnostics). */
  let longestGapMs = 0;
  let session: OpenSession | null = null;
  /** A checkpoint whose write failed; it is resent unchanged before anything else. */
  let unconfirmed: UsageCheckpoint | null = null;
  /** Measured time not yet in a checkpoint, by local date. */
  const pending = new Map<string, number>();
  /** Totals read from the database (and updated by our own applied checkpoints), by local date. */
  const persisted = new Map<string, number>();
  let health: TrackerHealth = 'ok';

  const repository = (): UsageRepository => {
    const repo = deps.usage();
    if (repo === null) {
      throw new StorageError('unavailable', 'Local storage is not open.');
    }
    return repo;
  };

  const addPending = ({ localDate, ms }: UsageAllocation) => {
    if (ms > 0) {
      pending.set(localDate, (pending.get(localDate) ?? 0) + ms);
    }
  };

  /** Adds the running interval's time up to `until` (monotonic, default now) to `pending`. */
  const measure = (until: number = deps.monotonic.now()) => {
    if (!counting || measuredTo === null) {
      return;
    }
    const elapsed = until - measuredTo;
    measuredTo = Math.max(measuredTo, until);
    if (!(elapsed > 0)) {
      return;
    }
    longestGapMs = Math.max(longestGapMs, elapsed);
    if (elapsed > maxGapMs) {
      devLog('usage', { event: 'gap-not-counted', ms: Math.round(elapsed) });
      return;
    }
    const total = elapsed + carryMs;
    const credited = Math.floor(total);
    carryMs = total - credited;
    if (credited === 0) {
      return;
    }
    // The span ends now on the wall clock; only its date assignment depends on the wall clock.
    const end = Math.max(credited, deps.clock.now());
    allocateUsage(end - credited, end, deps.calendar()).forEach(addPending);
  };

  const unsavedFor = (localDate: string): number => {
    const queued =
      unconfirmed?.allocations
        .filter((allocation) => allocation.localDate === localDate)
        .reduce((sum, allocation) => sum + allocation.ms, 0) ?? 0;
    return (pending.get(localDate) ?? 0) + queued;
  };

  const sendUnconfirmed = async (repo: UsageRepository) => {
    const checkpoint = unconfirmed;
    if (checkpoint === null) {
      return;
    }
    try {
      const result = await repo.recordCheckpoint(checkpoint);
      unconfirmed = null;
      for (const { localDate, ms } of checkpoint.allocations) {
        const known = persisted.get(localDate);
        if (result === 'duplicate') {
          // An earlier attempt was stored after all; read the total again.
          persisted.delete(localDate);
        } else if (known !== undefined) {
          persisted.set(localDate, known + ms);
        }
      }
    } catch (error) {
      if (error instanceof StorageError && error.code === 'not-found') {
        // The session row is gone (usage was cleared or storage replaced), so nothing of this
        // checkpoint was stored. Its time goes back to `pending` under a new session.
        unconfirmed = null;
        session = null;
        checkpoint.allocations.forEach(addPending);
        return;
      }
      throw error;
    }
  };

  /** Moves `pending` into a new numbered checkpoint, opening a session first if needed. */
  const prepareCheckpoint = async (repo: UsageRepository) => {
    const wall = deps.clock.now();
    if (session === null) {
      const startedAt = Math.max(0, Math.min(countingSince, wall));
      session = { id: await repo.startSession(startedAt), startedAt, sequence: 0 };
    }
    session.sequence += 1;
    unconfirmed = {
      sessionId: session.id,
      sequence: session.sequence,
      // A wall clock set back must not place the checkpoint before its session.
      checkpointAt: Math.max(wall, session.startedAt),
      allocations: [...pending].map(([localDate, ms]) => ({ localDate, ms })),
    };
    pending.clear();
  };

  const save = async (until: number) => {
    measure(until);
    try {
      const repo = repository();
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (unconfirmed === null) {
          if (pending.size === 0) {
            break;
          }
          await prepareCheckpoint(repo);
        }
        await sendUnconfirmed(repo);
      }
      health = unconfirmed === null && pending.size === 0 ? 'ok' : 'write-failed';
    } catch (error) {
      health = 'write-failed';
      devLog('usage', { event: 'write-failed', code: toStorageError(error, 'query-failed').code });
    }
  };

  const unsavedMs = () =>
    [...pending.values()].reduce((sum, ms) => sum + ms, 0) +
    (unconfirmed?.allocations.reduce((sum, allocation) => sum + allocation.ms, 0) ?? 0);

  return {
    initialize: () =>
      serialize(async () => {
        const repo = repository();
        const closed = await repo.closeInterruptedSessions();
        await repo.pruneSessions(Math.max(0, deps.clock.now() - SESSION_RETENTION_MS));
        persisted.clear();
        if (closed > 0) {
          devLog('usage', { event: 'interrupted-sessions-closed', count: closed });
        }
      }),

    setCounting: (next) => {
      const at = deps.monotonic.now();
      return serialize(async () => {
        if (next === counting) {
          return;
        }
        if (next) {
          counting = true;
          measuredTo = at;
          carryMs = 0;
          longestGapMs = 0;
          countingSince = deps.clock.now();
          devLog('usage', { event: 'counting-started' });
          return;
        }
        measure(at);
        counting = false;
        measuredTo = null;
        carryMs = 0;
        await save(at);
        if (session !== null && unconfirmed === null && pending.size === 0) {
          const { id } = session;
          session = null;
          try {
            await repository().endSession(id, deps.clock.now());
          } catch {
            // Left open; the next start closes it at its last checkpoint, which holds all its time.
          }
        }
        devLog('usage', {
          event: 'counting-stopped',
          unsavedMs: unsavedMs(),
          longestGapMs: Math.round(longestGapMs),
        });
      });
    },

    flush: () => {
      const at = deps.monotonic.now();
      return serialize(() => save(at));
    },

    usedMs: (localDate) => {
      const at = deps.monotonic.now();
      return serialize(async () => {
        measure(at);
        let stored = persisted.get(localDate);
        if (stored === undefined) {
          const rows = await repository().getDailyUsage(localDate, localDate);
          stored = rows[0]?.usedMs ?? 0;
          if (persisted.size >= MAX_CACHED_DATES) {
            persisted.clear();
          }
          persisted.set(localDate, stored);
        }
        return stored + unsavedFor(localDate);
      });
    },

    clearUsage: () => {
      const at = deps.monotonic.now();
      return serialize(async () => {
        measure(at);
        await repository().clearUsage();
        // Everything measured so far belonged to the deleted history.
        pending.clear();
        unconfirmed = null;
        persisted.clear();
        session = null;
        health = 'ok';
        if (counting) {
          measuredTo = Math.max(at, measuredTo ?? at);
          carryMs = 0;
          countingSince = deps.clock.now();
        }
      });
    },

    reset: () =>
      serialize(async () => {
        counting = false;
        measuredTo = null;
        carryMs = 0;
        session = null;
        unconfirmed = null;
        pending.clear();
        persisted.clear();
        health = 'ok';
      }),

    isCounting: () => counting,
    health: () => health,
    unsavedMs,
  };
}
