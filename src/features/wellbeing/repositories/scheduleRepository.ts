import { asRow, booleanColumn, integerColumn } from '@/storage/rows';
import type { SqlDatabase } from '@/storage/sqlDatabase';
import { StorageError, toStorageError } from '@/storage/storageError';

import {
  validateWindowInput,
  type BlockedWindow,
  type BlockedWindowInput,
} from '../domain/schedule';

export interface ScheduleRepository {
  /** All blocked periods, oldest first. */
  list(): Promise<BlockedWindow[]>;
  create(input: BlockedWindowInput): Promise<BlockedWindow>;
  update(id: number, input: BlockedWindowInput): Promise<BlockedWindow>;
  setEnabled(id: number, enabled: boolean): Promise<void>;
  remove(id: number): Promise<void>;
}

const COLUMNS = 'id, enabled, weekday_mask, start_minute, end_minute';

export function parseWindowRow(value: unknown): BlockedWindow {
  const row = asRow(value);
  const window: BlockedWindow = {
    id: integerColumn(row, 'id'),
    enabled: booleanColumn(row, 'enabled'),
    weekdayMask: integerColumn(row, 'weekday_mask'),
    startMinute: integerColumn(row, 'start_minute'),
    endMinute: integerColumn(row, 'end_minute'),
  };
  if (validateWindowInput(window).length > 0) {
    throw new StorageError('invalid-data', 'A stored blocked period is invalid.');
  }
  return window;
}

function assertValid(input: BlockedWindowInput): void {
  if (typeof input.enabled !== 'boolean' || validateWindowInput(input).length > 0) {
    throw new StorageError('invalid-input', 'The blocked period is invalid.');
  }
}

function assertId(id: number): void {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new StorageError('invalid-input', 'The blocked period ID is invalid.');
  }
}

export function createScheduleRepository(db: SqlDatabase): ScheduleRepository {
  const guarded = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw toStorageError(error, 'query-failed');
    }
  };

  return {
    list: () =>
      guarded(async () => {
        const rows = await db.getAll(`SELECT ${COLUMNS} FROM blocked_windows ORDER BY id`);
        return rows.map(parseWindowRow);
      }),

    create: async (input) => {
      assertValid(input);
      return guarded(async () => {
        const result = await db.run(
          `INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute)
           VALUES (?, ?, ?, ?)`,
          [input.enabled ? 1 : 0, input.weekdayMask, input.startMinute, input.endMinute],
        );
        return { id: result.lastInsertRowId, ...pick(input) };
      });
    },

    update: async (id, input) => {
      assertId(id);
      assertValid(input);
      return guarded(async () => {
        const result = await db.run(
          `UPDATE blocked_windows
           SET enabled = ?, weekday_mask = ?, start_minute = ?, end_minute = ?
           WHERE id = ?`,
          [input.enabled ? 1 : 0, input.weekdayMask, input.startMinute, input.endMinute, id],
        );
        if (result.changes === 0) {
          throw new StorageError('not-found', 'The blocked period no longer exists.');
        }
        return { id, ...pick(input) };
      });
    },

    setEnabled: async (id, enabled) => {
      assertId(id);
      return guarded(async () => {
        const result = await db.run('UPDATE blocked_windows SET enabled = ? WHERE id = ?', [
          enabled ? 1 : 0,
          id,
        ]);
        if (result.changes === 0) {
          throw new StorageError('not-found', 'The blocked period no longer exists.');
        }
      });
    },

    remove: async (id) => {
      assertId(id);
      return guarded(async () => {
        const result = await db.run('DELETE FROM blocked_windows WHERE id = ?', [id]);
        if (result.changes === 0) {
          throw new StorageError('not-found', 'The blocked period no longer exists.');
        }
      });
    },
  };
}

/** Copies only the stored fields (callers may pass objects with extra properties). */
function pick(input: BlockedWindowInput): BlockedWindowInput {
  return {
    enabled: input.enabled,
    weekdayMask: input.weekdayMask,
    startMinute: input.startMinute,
    endMinute: input.endMinute,
  };
}
