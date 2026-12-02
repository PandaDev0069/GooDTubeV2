import { systemClock } from '@/platform/clock';
import { openAppDatabase } from '@/storage/appDatabase';
import { deleteExpoDatabase, openExpoConnection } from '@/storage/expoConnection';

import { createDeviceCalendar } from '../domain/calendar';
import { createWellbeingRepositories } from '../repositories';
import type { WellbeingDeps } from './wellbeingStore';

/** Device storage (expo-sqlite), system clock and the device time zone. */
export function createProductionDeps(): WellbeingDeps {
  return {
    open: async () => {
      const db = await openAppDatabase(openExpoConnection);
      return { repositories: createWellbeingRepositories(db), close: () => db.close() };
    },
    deleteStorage: deleteExpoDatabase,
    clock: systemClock,
    calendar: createDeviceCalendar,
  };
}
