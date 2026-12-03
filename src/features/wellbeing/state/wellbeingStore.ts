import { createStore, type StoreApi } from 'zustand/vanilla';

import type { LifecycleSource } from '@/platform/appLifecycle';
import type { Clock, MonotonicClock, Scheduler } from '@/platform/clock';
import { StorageError, toStorageError, type StorageErrorCode } from '@/storage/storageError';

import type { TimeZoneCalendar } from '../domain/calendar';
import { DEFAULT_DAILY_LIMIT, type DailyLimitSettings } from '../domain/dailyLimit';
import { addDays, formatLocalDate } from '../domain/localDate';
import type { BlockedWindow, BlockedWindowInput } from '../domain/schedule';
import { usageSeries, type DailyUsage } from '../domain/usage';
import type { WellbeingRepositories } from '../repositories';
import type { EngineSlot } from './engineSlot';

/** An open database with its repositories. */
export interface StorageSession {
  readonly repositories: WellbeingRepositories;
  close(): Promise<void>;
}

export interface WellbeingDeps {
  open(): Promise<StorageSession>;
  /** Deletes the database file (recovery). Called only while no session is open. */
  deleteStorage(): Promise<void>;
  /** Wall clock: calendar days and blocked periods. */
  readonly clock: Clock;
  /** Elapsed time for usage accounting (M5). */
  readonly monotonic: MonotonicClock;
  readonly scheduler: Scheduler;
  readonly lifecycle: LifecycleSource;
  /** Calendar of the current time zone; called for every evaluation so zone changes apply. */
  calendar(): TimeZoneCalendar;
  /**
   * Shared by the engines of one app process, so a newer engine retires an older one (see
   * `EngineSlot`). Without it, engines are independent.
   */
  readonly engineSlot?: EngineSlot;
}

export interface WellbeingStoreOptions {
  /**
   * Deletes usage history. The well-being engine passes the usage tracker here, so clearing is
   * ordered with the tracker's own writes and an active session cannot count time twice.
   */
  readonly clearUsage?: (repositories: WellbeingRepositories) => Promise<void>;
}

export type WriteResult =
  { readonly ok: true } | { readonly ok: false; readonly code: StorageErrorCode };

export const HISTORY_DAYS = 7;

/**
 * Longest time that opening and first reading the database may take (M6.1). A device normally needs
 * well under a second; after this the screens show a storage error with Try again, and Watch stays
 * blocked.
 */
export const STORAGE_LOAD_TIMEOUT_MS = 10_000;

export interface WellbeingState {
  readonly status: 'loading' | 'ready' | 'error';
  /** Why loading failed (status `error`). */
  readonly errorCode: StorageErrorCode | null;
  readonly dailyLimit: DailyLimitSettings;
  readonly windows: readonly BlockedWindow[];
  /** `HISTORY_DAYS` days ending with `usageDate`, oldest first, zero-filled. */
  readonly recentUsage: readonly DailyUsage[];
  /** Local date (`YYYY-MM-DD`) that was "today" when usage was read. */
  readonly usageDate: string | null;
  /** Increases whenever a new database session opens (start, retry, reset); 0 before the first. */
  readonly storageGeneration: number;
  /** Increases whenever usage history is cleared. */
  readonly usageVersion: number;

  /** Repositories of the open database while `status` is `ready`; otherwise `null`. */
  repositories(): WellbeingRepositories | null;

  load(): Promise<void>;
  refreshUsage(): Promise<void>;
  saveDailyLimit(limit: DailyLimitSettings): Promise<WriteResult>;
  createWindow(input: BlockedWindowInput): Promise<WriteResult>;
  updateWindow(id: number, input: BlockedWindowInput): Promise<WriteResult>;
  setWindowEnabled(id: number, enabled: boolean): Promise<WriteResult>;
  deleteWindow(id: number): Promise<WriteResult>;
  clearUsage(): Promise<WriteResult>;
  /** Closes and deletes the database, then loads a new empty one (after user confirmation). */
  resetStorage(): Promise<WriteResult>;
  /**
   * Closes the database for good (the engine was retired, see `EngineSlot`): status `error`, no
   * repositories; an open in progress is closed when it completes.
   */
  close(): Promise<void>;
}

export type WellbeingStore = StoreApi<WellbeingState>;

/**
 * Shared well-being data for the Usage and Settings screens (and M5's access controller). SQLite
 * stays canonical: every write goes to the database first and the state is updated only from what
 * was stored, so a failed write never shows unsaved values.
 *
 * Opening is bounded and single (M6.1): `load` gives up after `STORAGE_LOAD_TIMEOUT_MS` with the
 * error `timeout`, but the open it started is not abandoned. A retry waits for that same open
 * instead of starting a second connection; if it finishes late, the next load uses it. A reset
 * waits for it too, so the database file is never deleted while a connection may be opening.
 */
export function createWellbeingStore(
  deps: WellbeingDeps,
  options: WellbeingStoreOptions = {},
): WellbeingStore {
  const clearUsage =
    options.clearUsage ??
    ((repositories: WellbeingRepositories) => repositories.usage.clearUsage());
  let session: StorageSession | null = null;
  /** The open in progress, if any; at most one exists at a time. */
  let opening: Promise<StorageSession> | null = null;
  /** Sessions opened so far; published as `storageGeneration`. */
  let sessionsOpened = 0;
  // Results of an older load (for example, before a reset) must not overwrite newer state.
  let generation = 0;

  /** Rejects with the error `timeout` if `work` has not settled in time; `work` itself goes on. */
  const withinTimeLimit = <T>(work: Promise<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = deps.scheduler.setTimeout(() => {
        reject(new StorageError('timeout', 'Local storage did not respond in time.'));
      }, STORAGE_LOAD_TIMEOUT_MS);
      work.then(
        (value) => {
          deps.scheduler.clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          deps.scheduler.clearTimeout(timer);
          reject(error);
        },
      );
    });

  /** The open session, the open in progress, or a new open; never two connections at once. */
  const openSession = (): Promise<StorageSession> => {
    if (session !== null) {
      return Promise.resolve(session);
    }
    if (opening === null) {
      opening = deps.open().then(
        (opened) => {
          opening = null;
          session = opened;
          sessionsOpened += 1;
          return opened;
        },
        (error: unknown) => {
          opening = null;
          throw error;
        },
      );
    }
    return opening;
  };

  return createStore<WellbeingState>()((set, get) => {
    const readUsage = async (repositories: WellbeingRepositories) => {
      const today = deps.calendar().toLocal(deps.clock.now()).date;
      const from = addDays(today, -(HISTORY_DAYS - 1));
      const records = await repositories.usage.getDailyUsage(
        formatLocalDate(from),
        formatLocalDate(today),
      );
      return {
        recentUsage: usageSeries(records, today, HISTORY_DAYS),
        usageDate: formatLocalDate(today),
      };
    };

    /** Runs a write, then re-reads what it changed. */
    const write = async (
      work: (repositories: WellbeingRepositories) => Promise<Partial<WellbeingState>>,
    ): Promise<WriteResult> => {
      if (session === null || get().status !== 'ready') {
        return { ok: false, code: 'unavailable' };
      }
      const current = generation;
      try {
        const changes = await work(session.repositories);
        if (current === generation) {
          set(changes);
        }
        return { ok: true };
      } catch (error) {
        return { ok: false, code: toStorageError(error, 'query-failed').code };
      }
    };

    const load = async () => {
      generation += 1;
      const current = generation;
      set({ status: 'loading', errorCode: null });
      try {
        const loaded = await withinTimeLimit(
          (async () => {
            const { repositories } = await openSession();
            const [dailyLimit, windows, usage] = await Promise.all([
              repositories.settings.getDailyLimit(),
              repositories.schedules.list(),
              readUsage(repositories),
            ]);
            return { dailyLimit, windows, ...usage };
          })(),
        );
        if (current === generation) {
          set({
            status: 'ready',
            errorCode: null,
            ...loaded,
            storageGeneration: sessionsOpened,
          });
        }
      } catch (error) {
        if (current === generation) {
          set({ status: 'error', errorCode: toStorageError(error, 'unavailable').code });
        }
      }
    };

    return {
      status: 'loading',
      errorCode: null,
      dailyLimit: DEFAULT_DAILY_LIMIT,
      windows: [],
      recentUsage: [],
      usageDate: null,
      storageGeneration: 0,
      usageVersion: 0,

      repositories: () => (get().status === 'ready' ? (session?.repositories ?? null) : null),

      load,

      refreshUsage: async () => {
        await write(readUsage);
      },

      saveDailyLimit: (limit) =>
        write(async (repositories) => {
          await repositories.settings.saveDailyLimit(limit);
          return { dailyLimit: await repositories.settings.getDailyLimit() };
        }),

      createWindow: (input) =>
        write(async (repositories) => {
          await repositories.schedules.create(input);
          return { windows: await repositories.schedules.list() };
        }),

      updateWindow: (id, input) =>
        write(async (repositories) => {
          await repositories.schedules.update(id, input);
          return { windows: await repositories.schedules.list() };
        }),

      setWindowEnabled: (id, enabled) =>
        write(async (repositories) => {
          await repositories.schedules.setEnabled(id, enabled);
          return { windows: await repositories.schedules.list() };
        }),

      deleteWindow: (id) =>
        write(async (repositories) => {
          await repositories.schedules.remove(id);
          return { windows: await repositories.schedules.list() };
        }),

      clearUsage: () =>
        write(async (repositories) => {
          await clearUsage(repositories);
          return { ...(await readUsage(repositories)), usageVersion: get().usageVersion + 1 };
        }),

      resetStorage: async () => {
        generation += 1;
        set({ status: 'loading', errorCode: null });
        try {
          if (opening !== null) {
            // A connection may still be opening: wait for it (bounded) so it can be closed before
            // the file is deleted. If it failed, nothing is open.
            await withinTimeLimit(opening).catch((error: unknown) => {
              if (error instanceof StorageError && error.code === 'timeout') {
                throw error;
              }
            });
          }
          const closing = session;
          session = null;
          await closing?.close().catch(() => undefined);
          await deps.deleteStorage();
        } catch (error) {
          set({ status: 'error', errorCode: toStorageError(error, 'unavailable').code });
          return { ok: false, code: toStorageError(error, 'unavailable').code };
        }
        await load();
        const { status, errorCode } = get();
        return status === 'ready' ? { ok: true } : { ok: false, code: errorCode ?? 'unavailable' };
      },

      close: async () => {
        generation += 1;
        set({ status: 'error', errorCode: 'unavailable' });
        if (opening !== null) {
          await opening.catch(() => undefined);
        }
        const closing = session;
        session = null;
        await closing?.close().catch(() => undefined);
      },
    };
  });
}
