/**
 * Blocked-navigation recovery (Y05). When a Shorts route is reached despite the veto (Android's
 * 250 ms fail-open, same-document navigation, history traversal), the app covers the page, pauses
 * media and navigates away:
 * 1. first attempt: back in page history when there is history (keeps the user's place);
 * 2. otherwise or next: a fresh home page;
 * 3. too many attempts within the window: stop and let the user choose (no redirect loops).
 * Several native events report one navigation; events for the route just handled are ignored for a
 * short time so one detection causes one action.
 */

export const RECOVERY_WINDOW_MS = 15_000;
export const MAX_RECOVERY_ATTEMPTS = 3;
export const DUPLICATE_EVENT_MS = 3_000;

export type RecoveryPhase = 'idle' | 'recovering' | 'stopped';
export type RecoveryAction = 'none' | 'go-back' | 'go-home' | 'stop';

export interface RecoveryState {
  readonly phase: RecoveryPhase;
  /** Times of recent attempts (ms), for loop detection. */
  readonly attempts: readonly number[];
  /** The route key last handled; in memory only, never logged. */
  readonly handledKey: string | null;
  readonly handledAt: number;
}

export const initialRecoveryState: RecoveryState = {
  phase: 'idle',
  attempts: [],
  handledKey: null,
  handledAt: 0,
};

export interface Detection {
  readonly key: string;
  readonly now: number;
  readonly canGoBack: boolean;
  /** Set by the watchdog when an earlier action did not leave the route. */
  readonly force?: boolean;
}

export function onShortsDetected(
  state: RecoveryState,
  detection: Detection,
): { state: RecoveryState; action: RecoveryAction } {
  const { key, now, canGoBack, force = false } = detection;
  if (state.phase === 'stopped') {
    return { state, action: 'none' };
  }
  if (
    !force &&
    state.phase === 'recovering' &&
    key === state.handledKey &&
    now - state.handledAt < DUPLICATE_EVENT_MS
  ) {
    return { state, action: 'none' };
  }
  const attempts = state.attempts.filter((t) => now - t < RECOVERY_WINDOW_MS);
  if (attempts.length >= MAX_RECOVERY_ATTEMPTS) {
    return {
      state: { phase: 'stopped', attempts, handledKey: key, handledAt: now },
      action: 'stop',
    };
  }
  const action: RecoveryAction = attempts.length === 0 && canGoBack ? 'go-back' : 'go-home';
  return {
    state: { phase: 'recovering', attempts: [...attempts, now], handledKey: key, handledAt: now },
    action,
  };
}

/** An ordinary page is shown again: recovery is over (attempts stay for loop detection). */
export function onAllowedPage(state: RecoveryState): RecoveryState {
  return state.phase === 'recovering' ? { ...state, phase: 'idle', handledKey: null } : state;
}

/** The user chose to continue from the stopped state. */
export function resetRecovery(): RecoveryState {
  return initialRecoveryState;
}
