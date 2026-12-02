import { createWellbeingRepositories } from '@/features/wellbeing/repositories';
import type { WellbeingDeps } from '@/features/wellbeing/state/wellbeingStore';
import { openAppDatabase } from '@/storage/appDatabase';
import type { SqlDatabase } from '@/storage/sqlDatabase';

import { openNodeConnection, type NodeConnectionOptions } from './nodeSqlite';
import { zoneCalendar } from './zoneCalendar';

export interface TestDeps extends WellbeingDeps {
  /** The open database (for inspecting writes). */
  db(): SqlDatabase;
  /** Opens the database if needed and runs statements, as stored data before a screen loads. */
  seed(...statements: string[]): Promise<void>;
  setNow(instant: number): void;
  /** Makes `open()` fail until cleared. */
  failOpen(fail: boolean): void;
  deleteCount(): number;
}

/**
 * Well-being dependencies on a real in-memory SQLite database and a controllable clock. Like a
 * file on a device, the database persists across `open()` calls until it is closed.
 */
export function createTestDeps(
  options: {
    readonly now?: number;
    readonly timeZone?: string;
    readonly connection?: NodeConnectionOptions;
  } = {},
): TestDeps {
  let now = options.now ?? Date.parse('2026-12-07T12:00:00+09:00');
  let current: SqlDatabase | null = null;
  let shouldFail = false;
  let deletes = 0;
  const calendar = zoneCalendar(options.timeZone ?? 'Asia/Tokyo');

  const ensureOpen = async (): Promise<SqlDatabase> => {
    if (current === null) {
      const db = await openAppDatabase(async () => openNodeConnection(options.connection));
      const close = db.close;
      current = {
        ...db,
        close: async () => {
          current = null;
          await close();
        },
      };
    }
    return current;
  };

  return {
    open: async () => {
      if (shouldFail) {
        throw new Error('disk I/O error');
      }
      const db = await ensureOpen();
      return { repositories: createWellbeingRepositories(db), close: () => db.close() };
    },
    deleteStorage: async () => {
      deletes += 1;
    },
    clock: { now: () => now },
    calendar: () => calendar,
    db: () => {
      if (current === null) {
        throw new Error('No database is open.');
      }
      return current;
    },
    seed: async (...statements) => {
      const db = await ensureOpen();
      for (const statement of statements) {
        await db.exec(statement);
      }
    },
    setNow: (instant) => {
      now = instant;
    },
    failOpen: (fail) => {
      shouldFail = fail;
    },
    deleteCount: () => deletes,
  };
}
