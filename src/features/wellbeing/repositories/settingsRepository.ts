import { asRow, booleanColumn, integerColumn } from '@/storage/rows';
import type { SqlDatabase } from '@/storage/sqlDatabase';
import { StorageError, toStorageError } from '@/storage/storageError';

import { isValidLimitMinutes, type DailyLimitSettings } from '../domain/dailyLimit';

export interface SettingsRepository {
  getDailyLimit(): Promise<DailyLimitSettings>;
  saveDailyLimit(limit: DailyLimitSettings): Promise<void>;
}

export function createSettingsRepository(db: SqlDatabase): SettingsRepository {
  return {
    async getDailyLimit() {
      try {
        const row = await db.getFirst(
          'SELECT daily_limit_enabled, daily_limit_minutes FROM app_settings WHERE id = 1',
        );
        if (row === null) {
          throw new StorageError('invalid-data', 'The settings row is missing.');
        }
        const record = asRow(row);
        const limit = {
          enabled: booleanColumn(record, 'daily_limit_enabled'),
          minutes: integerColumn(record, 'daily_limit_minutes'),
        };
        if (!isValidLimitMinutes(limit.minutes)) {
          throw new StorageError('invalid-data', 'The stored daily limit is out of range.');
        }
        return limit;
      } catch (error) {
        throw toStorageError(error, 'query-failed');
      }
    },

    async saveDailyLimit(limit) {
      if (typeof limit.enabled !== 'boolean' || !isValidLimitMinutes(limit.minutes)) {
        throw new StorageError('invalid-input', 'The daily limit must be 1–1440 minutes.');
      }
      try {
        const result = await db.run(
          'UPDATE app_settings SET daily_limit_enabled = ?, daily_limit_minutes = ? WHERE id = 1',
          [limit.enabled ? 1 : 0, limit.minutes],
        );
        if (result.changes !== 1) {
          throw new StorageError('invalid-data', 'The settings row is missing.');
        }
      } catch (error) {
        throw toStorageError(error, 'query-failed');
      }
    },
  };
}
