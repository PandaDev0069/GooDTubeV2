import { devLog } from '@/shared/logging/devLog';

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
   * that re-runs the effect neither resets usage tracking nor removes the browser (M6.1). Starting
   * retires another engine of the same `engineSlot` (an Android activity relaunch, M6.1).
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

  const slot = deps.engineSlot;
  const engine: WellbeingEngine = {
    store,
    tracker,
    coordinator,
    start: () => {
      const previous = slot?.current ?? null;
      if (previous !== null && previous.owner !== engine) {
        devLog('policy', { event: 'engine-replaced' });
        previous.retire();
      }
      const stopCoordinator = coordinator.start();
      if (store.getState().status !== 'ready') {
        void store.getState().load();
      }
      let stopped = false;
      // The engine stays in the slot after it stops: React may remove the old root before or after
      // the new root starts, and either way the next engine retires this one (closing storage).
      const stop = () => {
        if (stopped) {
          return;
        }
        stopped = true;
        stopCoordinator(); // stops counting and saves (queued in the tracker)
      };
      if (slot !== undefined) {
        slot.current = {
          owner: engine,
          retire: () => {
            stop();
            // Queued after the final save; then the database connection is released.
            void tracker
              .flush()
              .catch(() => undefined)
              .then(() => store.getState().close())
              .then(() => devLog('policy', { event: 'previous-engine-closed' }));
          },
        };
      }
      return stop;
    },
  };
  return engine;
}
