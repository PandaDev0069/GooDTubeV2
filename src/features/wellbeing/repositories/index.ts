import type { SqlDatabase } from '@/storage/sqlDatabase';

import { createScheduleRepository, type ScheduleRepository } from './scheduleRepository';
import { createSettingsRepository, type SettingsRepository } from './settingsRepository';
import { createUsageRepository, type UsageRepository } from './usageRepository';

export interface WellbeingRepositories {
  readonly settings: SettingsRepository;
  readonly schedules: ScheduleRepository;
  readonly usage: UsageRepository;
}

export function createWellbeingRepositories(db: SqlDatabase): WellbeingRepositories {
  return {
    settings: createSettingsRepository(db),
    schedules: createScheduleRepository(db),
    usage: createUsageRepository(db),
  };
}
