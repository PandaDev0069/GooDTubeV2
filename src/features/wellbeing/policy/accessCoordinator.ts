import { createStore, type StoreApi } from 'zustand/vanilla';

import type { AppLifecycle, LifecycleSource } from '@/platform/appLifecycle';
import type { Clock, MonotonicClock, Scheduler, TimerHandle } from '@/platform/clock';
import { devLog } from '@/shared/logging/devLog';
import { toStorageError, type StorageErrorCode } from '@/storage/storageError';

import { evaluateAccess, STORAGE_UNAVAILABLE, type AccessDecision } from '../domain/access';
import type { TimeZoneCalendar } from '../domain/calendar';
import { formatLocalDate } from '../domain/localDate';
import { isCountingUsage } from '../domain/usage';
import type { WellbeingState, WellbeingStore } from '../state/wellbeingStore';
import type { UsageTracker } from '../tracking/usageTracker';
import { nextDeadline, utcOffsetMinutes } from './deadlines';

/** Interval of usage checkpoints and of the watchdog evaluation while the app is not in the background. */
export const CHECKPOINT_INTERVAL_MS = 5_000;

/**
 * Longest an evaluation may take (M6.1). Its storage calls normally finish within milliseconds. An
 * evaluation still running after this withdraws access at once (storage error `timeout`, counting
 * stopped), because every later evaluation, including deadlines, waits for it; its own result is
 * discarded when it ends, and a new evaluation follows.
 */
export const EVALUATION_TIMEOUT_MS = 10_000;

/**
 * An evaluation timer that fires this much later than asked shows that JavaScript itself did not
 * run (a long stall or a frozen process), not that storage failed to answer: storage may have
 * answered meanwhile, so the evaluation gets another period instead of a timeout.
 */
const TIMER_LATENESS_TOLERANCE_MS = 2_000;

/** A wall-clock change larger than this between two evaluations is reported as a clock change. */
const CLOCK_CHANGE_TOLERANCE_MS = 2_000;

/** Longest single timer; a later deadline is reached through intermediate evaluations. */
const MAX_TIMER_MS = 6 * 60 * 60 * 1000;

export type EvaluationTrigger =
  | 'startup'
  | 'lifecycle'
  | 'navigation'
  | 'settings'
  | 'usage-cleared'
  | 'deadline'
  | 'watchdog'
  | 'retry';

export interface AccessState {
  /**
   * - `initializing`: storage or the tracker is not ready; nothing may be shown yet.
   * - `ready`: `decision` is authoritative.
   * - `error`: storage could not be opened or read; access is denied (fail closed).
   */
  readonly status: 'initializing' | 'ready' | 'error';
  /** `null` only while initializing. */
  readonly decision: AccessDecision | null;
  /** Saved plus unsaved usage today, at `evaluatedAt`. */
  readonly usedTodayMs: number;
  /** Wall-clock time of the last evaluation. */
  readonly evaluatedAt: number;
  readonly lifecycle: AppLifecycle;
  /** Whether usage is being counted. */
  readonly counting: boolean;
  /** Why storage failed (`error`, or usage that could not be saved). */
  readonly errorCode: StorageErrorCode | null;
  /** Usage could not be saved; access is denied until a save succeeds. */
  readonly usageNotSaved: boolean;
  /**
   * The app has been in the background and no evaluation started since its return has finished:
   * `decision` may be out of date (timers do not run in the background), so the browser must stay
   * suspended until it is cleared.
   */
  readonly revalidating: boolean;
}

export interface AccessCoordinatorDeps {
  readonly clock: Clock;
  readonly monotonic: MonotonicClock;
  readonly scheduler: Scheduler;
  calendar(): TimeZoneCalendar;
  readonly lifecycle: LifecycleSource;
  readonly store: WellbeingStore;
  readonly tracker: UsageTracker;
  readonly checkpointIntervalMs?: number;
  readonly evaluationTimeoutMs?: number;
}

/**
 * The single authority on whether the Watch browser may exist (M5.2). It combines the stored
 * settings, saved and unsaved usage, the clocks, the app lifecycle and storage readiness, and it
 * tells the usage tracker when time counts.
 *
 * - Evaluations run one at a time; requests that arrive while one is queued share it.
 * - Next evaluation: at the earliest deadline (limit exhausted, blocked period starts or ends,
 *   midnight) and at least every checkpoint interval while the app is not in the background. The
 *   periodic evaluation also detects wall-clock and time-zone changes, because timers measure
 *   elapsed time and a changed clock moves every wall-clock deadline.
 * - Leaving the foreground or the Watch screen stops counting at once; on return the policy is
 *   evaluated again before counting restarts, since timers may not have run in the background.
 * - Fails closed: until storage and the tracker are ready nothing is allowed, and a failed usage
 *   save denies access until a save succeeds.
 */
export interface AccessCoordinator {
  readonly state: StoreApi<AccessState>;
  /** Subscribes to the lifecycle and the store and evaluates; returns a stop function. */
  start(): () => void;
  /** The Watch screen gained or lost focus. */
  setWatchFocused(focused: boolean): void;
  /** The browser (and its WebView) was mounted or unmounted on the Watch screen. */
  setBrowserMounted(mounted: boolean): void;
  evaluate(trigger: EvaluationTrigger): Promise<void>;
  /** Retries after a storage error: reloads storage or retries the usage save. */
  retry(): Promise<void>;
}

const USAGE_NOT_SAVED: AccessDecision = STORAGE_UNAVAILABLE;

function storeChanged(next: WellbeingState, previous: WellbeingState): boolean {
  return (
    next.status !== previous.status ||
    next.dailyLimit !== previous.dailyLimit ||
    next.windows !== previous.windows ||
    next.storageGeneration !== previous.storageGeneration ||
    next.usageVersion !== previous.usageVersion
  );
}

export function createAccessCoordinator(deps: AccessCoordinatorDeps): AccessCoordinator {
  const { clock, monotonic, scheduler, tracker, store } = deps;
  const checkpointIntervalMs = deps.checkpointIntervalMs ?? CHECKPOINT_INTERVAL_MS;
  const evaluationTimeoutMs = deps.evaluationTimeoutMs ?? EVALUATION_TIMEOUT_MS;

  const state = createStore<AccessState>()(() => ({
    status: 'initializing',
    decision: null,
    usedTodayMs: 0,
    evaluatedAt: clock.now(),
    lifecycle: deps.lifecycle.current(),
    counting: false,
    errorCode: null,
    usageNotSaved: false,
    revalidating: false,
  }));

  let watchFocused = false;
  let browserMounted = false;
  let running = false;
  /** Storage generation the tracker was initialized for. */
  let preparedGeneration: number | null = null;
  let lastSaveMono = monotonic.now();
  let lastObservation: { mono: number; wall: number; offset: number } | null = null;
  /** Counts lifecycle changes, so an evaluation can tell whether one happened while it ran. */
  let lifecycleEpoch = 0;

  let deadlineTimer: TimerHandle | null = null;
  let watchdogTimer: TimerHandle | null = null;
  let scheduledDeadline: number | null = null;

  const clearTimers = () => {
    if (deadlineTimer !== null) {
      scheduler.clearTimeout(deadlineTimer);
      deadlineTimer = null;
    }
    if (watchdogTimer !== null) {
      scheduler.clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
    scheduledDeadline = null;
  };

  // --- Serialized evaluation ------------------------------------------------------------------
  let tail: Promise<void> = Promise.resolve();
  let queued: Promise<void> | null = null;
  let queuedTriggers: EvaluationTrigger[] = [];

  const evaluate = (trigger: EvaluationTrigger): Promise<void> => {
    queuedTriggers.push(trigger);
    if (queued !== null) {
      return queued;
    }
    const next = tail
      .then(async () => {
        queued = null;
        const triggers = queuedTriggers;
        queuedTriggers = [];
        if (running) {
          await runWithinTimeLimit(triggers);
        }
      })
      .catch((error: unknown) => {
        devLog('policy', {
          event: 'evaluation-failed',
          code: toStorageError(error, 'query-failed').code,
        });
      });
    queued = next;
    tail = next;
    return next;
  };

  /**
   * Stops counting immediately: the tracker reads the time now, before any queued work. Sent even
   * when the tracker is not counting yet, because a start may still be queued.
   */
  const stopCountingNow = () => {
    void tracker.setCounting(false).catch(() => undefined);
    if (state.getState().counting) {
      state.setState({ counting: false });
    }
  };

  const observeClock = (now: number, mono: number, calendar: TimeZoneCalendar) => {
    const offset = utcOffsetMinutes(calendar, now);
    if (lastObservation !== null) {
      const drift = now - lastObservation.wall - (mono - lastObservation.mono);
      if (Math.abs(drift) > CLOCK_CHANGE_TOLERANCE_MS) {
        devLog('policy', { event: 'clock-changed', driftS: Math.round(drift / 1000) });
      }
      if (offset !== lastObservation.offset) {
        devLog('policy', { event: 'utc-offset-changed', minutes: offset - lastObservation.offset });
      }
    }
    lastObservation = { mono, wall: now, offset };
  };

  const schedule = (decision: AccessDecision | null, counting: boolean, now: number) => {
    clearTimers();
    if (!running || state.getState().lifecycle === 'background') {
      return; // Resuming evaluates again; timers may not run in the background anyway.
    }
    if (decision !== null) {
      const deadline = nextDeadline({ now, decision, counting, calendar: deps.calendar() });
      scheduledDeadline = deadline;
      deadlineTimer = scheduler.setTimeout(
        () => void evaluate('deadline'),
        Math.min(MAX_TIMER_MS, Math.max(0, deadline - now)),
      );
    }
    watchdogTimer = scheduler.setTimeout(() => void evaluate('watchdog'), checkpointIntervalMs);
  };

  const publishUnavailable = (
    status: 'initializing' | 'error',
    errorCode: StorageErrorCode | null,
  ) => {
    state.setState({
      status,
      decision: status === 'error' ? STORAGE_UNAVAILABLE : null,
      counting: false,
      errorCode,
      usageNotSaved: false,
      evaluatedAt: clock.now(),
    });
  };

  /** Runs one evaluation; past `evaluationTimeoutMs` access is withdrawn (EVALUATION_TIMEOUT_MS). */
  const runWithinTimeLimit = async (triggers: readonly EvaluationTrigger[]) => {
    const attempt = { expired: false };
    let timer: TimerHandle | null = null;
    const arm = () => {
      const armedAt = monotonic.now();
      timer = scheduler.setTimeout(() => {
        if (!running) {
          return;
        }
        if (monotonic.now() - armedAt > evaluationTimeoutMs + TIMER_LATENESS_TOLERANCE_MS) {
          devLog('policy', { event: 'evaluation-timer-late' });
          arm();
          return;
        }
        attempt.expired = true;
        devLog('policy', { event: 'evaluation-timeout', trigger: triggers.join('+') });
        clearTimers();
        stopCountingNow();
        publishUnavailable('error', 'timeout');
      }, evaluationTimeoutMs);
    };
    arm();
    try {
      await run(triggers, attempt);
    } finally {
      if (timer !== null) {
        scheduler.clearTimeout(timer);
      }
    }
    if (attempt.expired && running) {
      void evaluate('retry');
    }
  };

  const run = async (
    triggers: readonly EvaluationTrigger[],
    attempt: { readonly expired: boolean },
  ) => {
    const epoch = lifecycleEpoch;
    const wellbeing = store.getState();

    if (wellbeing.status !== 'ready') {
      stopCountingNow();
      if (preparedGeneration !== null) {
        preparedGeneration = null;
        await tracker.reset();
      }
      publishUnavailable(
        wellbeing.status === 'error' ? 'error' : 'initializing',
        wellbeing.errorCode,
      );
      clearTimers(); // The store reports when it is ready again.
      return;
    }

    if (preparedGeneration !== wellbeing.storageGeneration) {
      stopCountingNow();
      await tracker.reset();
      try {
        await tracker.initialize();
        preparedGeneration = wellbeing.storageGeneration;
      } catch (error) {
        publishUnavailable('error', toStorageError(error, 'unavailable').code);
        schedule(null, false, clock.now());
        return;
      }
    }

    const mono = monotonic.now();
    const now = clock.now();
    const calendar = deps.calendar();
    observeClock(now, mono, calendar);

    const checkpointDue = tracker.isCounting() && mono - lastSaveMono >= checkpointIntervalMs;
    if (
      checkpointDue ||
      tracker.health() === 'write-failed' ||
      triggers.includes('settings') ||
      triggers.includes('retry')
    ) {
      await tracker.flush();
      lastSaveMono = mono;
    }

    let usedTodayMs: number;
    try {
      usedTodayMs = await tracker.usedMs(formatLocalDate(calendar.toLocal(now).date));
    } catch (error) {
      stopCountingNow();
      publishUnavailable('error', toStorageError(error, 'query-failed').code);
      schedule(null, false, now);
      return;
    }

    const usageNotSaved = tracker.health() === 'write-failed';
    const decision = usageNotSaved
      ? USAGE_NOT_SAVED
      : evaluateAccess({
          now,
          dailyLimit: wellbeing.dailyLimit,
          windows: wellbeing.windows,
          usedTodayMs,
          calendar,
        });
    // Read after every await above: a lifecycle or navigation event may have arrived meanwhile and
    // already stopped counting; deciding on older values would start it again.
    const counting = isCountingUsage({
      appActive: state.getState().lifecycle === 'active',
      watchFocused,
      accessAllowed: decision.allowed,
      browserMounted,
    });

    if (attempt.expired) {
      return; // Access was withdrawn meanwhile; the evaluation that follows decides again.
    }
    const previous = state.getState();
    // Only an evaluation that read the clocks after the last lifecycle change, outside the
    // background, may confirm a decision after a return from the background.
    const fresh = epoch === lifecycleEpoch && previous.lifecycle !== 'background';
    // Published before the tracker stops, so the browser is removed without waiting for a write.
    state.setState({
      status: 'ready',
      decision,
      usedTodayMs,
      evaluatedAt: now,
      counting,
      errorCode: usageNotSaved ? 'query-failed' : null,
      usageNotSaved,
      revalidating: fresh ? false : previous.revalidating,
    });
    logTransition(previous, decision, triggers, now, usedTodayMs);

    if (counting !== tracker.isCounting()) {
      await tracker.setCounting(counting);
      lastSaveMono = monotonic.now();
    }
    schedule(decision, counting, now);
  };

  const logTransition = (
    previous: AccessState,
    decision: AccessDecision,
    triggers: readonly EvaluationTrigger[],
    now: number,
    usedTodayMs: number,
  ) => {
    const wasAllowed = previous.status === 'ready' && previous.decision?.allowed === true;
    if (previous.status === 'ready' && wasAllowed === decision.allowed) {
      return;
    }
    const fields: Record<string, string | number | boolean> = {
      event: decision.allowed ? 'allowed' : 'blocked',
      trigger: triggers.join('+'),
      usedMs: usedTodayMs,
    };
    if (!decision.allowed) {
      fields.reasons = decision.reasons.join('+');
    }
    if (triggers.includes('deadline') && scheduledDeadline !== null) {
      fields.latencyMs = now - scheduledDeadline;
    }
    devLog('policy', fields);
  };

  const onLifecycle = (lifecycle: AppLifecycle) => {
    if (lifecycle === state.getState().lifecycle) {
      return;
    }
    devLog('policy', { event: 'lifecycle', state: lifecycle });
    if (lifecycle !== 'active') {
      stopCountingNow();
    }
    lifecycleEpoch += 1;
    state.setState(lifecycle === 'background' ? { lifecycle, revalidating: true } : { lifecycle });
    if (lifecycle === 'background') {
      clearTimers();
    }
    void evaluate('lifecycle');
  };

  return {
    state,

    start: () => {
      running = true;
      state.setState({ lifecycle: deps.lifecycle.current() });
      devLog('policy', { event: 'started', lifecycle: state.getState().lifecycle });
      const unsubscribeLifecycle = deps.lifecycle.subscribe(onLifecycle);
      const unsubscribeStore = store.subscribe((next, previous) => {
        if (storeChanged(next, previous)) {
          void evaluate(next.usageVersion !== previous.usageVersion ? 'usage-cleared' : 'settings');
        }
      });
      void evaluate('startup');
      return () => {
        devLog('policy', { event: 'stopped' });
        running = false;
        unsubscribeLifecycle();
        unsubscribeStore();
        clearTimers();
        stopCountingNow();
      };
    },

    setWatchFocused: (focused) => {
      if (focused === watchFocused) {
        return;
      }
      watchFocused = focused;
      if (!focused) {
        stopCountingNow();
      }
      void evaluate('navigation');
    },

    setBrowserMounted: (mounted) => {
      if (mounted === browserMounted) {
        return;
      }
      browserMounted = mounted;
      if (!mounted) {
        stopCountingNow();
      }
      void evaluate('navigation');
    },

    evaluate,

    retry: async () => {
      if (store.getState().status === 'error') {
        await store.getState().load();
      }
      await evaluate('retry');
    },
  };
}
