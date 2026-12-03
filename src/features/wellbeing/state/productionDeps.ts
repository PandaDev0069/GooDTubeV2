import { systemLifecycle } from '@/platform/appLifecycle';
import { systemClock, systemMonotonicClock, systemScheduler } from '@/platform/clock';
import { openAppDatabase } from '@/storage/appDatabase';
import { deleteExpoDatabase, openExpoConnection } from '@/storage/expoConnection';

import { createWellbeingRepositories } from '../repositories';
import { createDeviceCalendar } from './deviceCalendar';
import { createEngineSlot } from './engineSlot';
import type { WellbeingDeps } from './wellbeingStore';

/** One per JavaScript runtime: every app root of this process shares it (see `EngineSlot`). */
const processEngineSlot = createEngineSlot();

/** Device storage (expo-sqlite), system clocks and timers, React Native AppState, device time zone. */
export function createProductionDeps(): WellbeingDeps {
  return {
    open: async () => {
      const db = await openAppDatabase(openExpoConnection);
      return { repositories: createWellbeingRepositories(db), close: () => db.close() };
    },
    deleteStorage: deleteExpoDatabase,
    clock: systemClock,
    monotonic: systemMonotonicClock,
    scheduler: systemScheduler,
    lifecycle: systemLifecycle,
    calendar: () => createDeviceCalendar(),
    engineSlot: processEngineSlot,
  };
}
