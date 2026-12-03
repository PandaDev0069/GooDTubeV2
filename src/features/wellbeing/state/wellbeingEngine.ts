import { createAccessCoordinator, type AccessCoordinator } from '../policy/accessCoordinator';
import { createUsageTracker, type UsageTracker } from '../tracking/usageTracker';
import { createWellbeingStore, type WellbeingDeps, type WellbeingStore } from './wellbeingStore';

/** Well-being for the whole app: stored settings, usage tracking and the access policy. */
export interface WellbeingEngine {
  readonly store: WellbeingStore;
  readonly tracker: UsageTracker;
  readonly coordinator: AccessCoordinator;
  /**
   * Opens storage (unless it is already open and loaded) and starts policy evaluation; returns a
   * stop function. Starting again after a stop keeps the open storage, so a development refresh
   * that re-runs the effect neither resets usage tracking nor removes the browser (M6.1).
   */
  start(): () => void;
}

export function createWellbeingEngine(deps: WellbeingDeps): WellbeingEngine {
  const holder: { store: WellbeingStore | null } = { store: null };
  const tracker = createUsageTracker({
    clock: deps.clock,
    monotonic: deps.monotonic,
    calendar: deps.calendar,
    usage: () => holder.store?.getState().repositories()?.usage ?? null,
  });
  // Clearing usage goes through the tracker so it is ordered with checkpoints of an active session.
  const store = createWellbeingStore(deps, { clearUsage: () => tracker.clearUsage() });
  holder.store = store;
  const coordinator = createAccessCoordinator({
    clock: deps.clock,
    monotonic: deps.monotonic,
    scheduler: deps.scheduler,
    calendar: deps.calendar,
    lifecycle: deps.lifecycle,
    store,
    tracker,
  });

  return {
    store,
    tracker,
    coordinator,
    start: () => {
      const stop = coordinator.start();
      if (store.getState().status !== 'ready') {
        void store.getState().load();
      }
      return stop;
    },
  };
}
