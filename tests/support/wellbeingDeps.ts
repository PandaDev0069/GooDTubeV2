import { createWellbeingRepositories } from '@/features/wellbeing/repositories';
import type { WellbeingDeps } from '@/features/wellbeing/state/wellbeingStore';
import { openAppDatabase } from '@/storage/appDatabase';
import type { SqlDatabase } from '@/storage/sqlDatabase';

import { createFakeLifecycle, createFakeTime, type FakeLifecycle, type FakeTime } from './fakeTime';
import { openNodeConnection, type NodeConnectionOptions } from './nodeSqlite';
import { zoneCalendar } from './zoneCalendar';

export interface TestDeps extends WellbeingDeps {
  /** The open database (for inspecting writes). */
  db(): SqlDatabase;
  /** Opens the database if needed and runs statements, as stored data before a screen loads. */
  seed(...statements: string[]): Promise<void>;
  /** Sets the wall clock (a manual clock change: elapsed time is unchanged). */
  setNow(instant: number): void;
  /** Changes the device time zone (IANA name); the next evaluation uses it. */
  setTimeZone(zone: string): void;
  readonly time: FakeTime;
  readonly fakeLifecycle: FakeLifecycle;
  /** Makes `open()` fail until cleared. */
  failOpen(fail: boolean): void;
  /**
   * Makes the next `open()` calls wait (a database that does not answer) until the returned
   * functions let them continue normally or fail.
   */
  holdOpen(): { readonly release: () => void; readonly fail: () => void };
  /** Number of `open()` calls so far. */
  openCount(): number;
  deleteCount(): number;
}

/**
 * Well-being dependencies on a real in-memory SQLite database, controllable clocks and timers
 * (`time`) and a controllable app lifecycle. Like a file on a device, the database persists across
 * `open()` calls until it is closed.
 */
export function createTestDeps(
  options: {
    readonly now?: number;
    readonly timeZone?: string;
    readonly connection?: NodeConnectionOptions;
  } = {},
): TestDeps {
  const time = createFakeTime(options.now ?? Date.parse('2026-12-07T12:00:00+09:00'));
  const fakeLifecycle = createFakeLifecycle('active');
  let current: SqlDatabase | null = null;
  let shouldFail = false;
  let deletes = 0;
  let opens = 0;
  let gate: Promise<void> | null = null;
  let calendar = zoneCalendar(options.timeZone ?? 'Asia/Tokyo');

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
      opens += 1;
      if (gate !== null) {
        await gate;
      }
      if (shouldFail) {
        throw new Error('disk I/O error');
      }
      const db = await ensureOpen();
      return { repositories: createWellbeingRepositories(db), close: () => db.close() };
    },
    deleteStorage: async () => {
      deletes += 1;
    },
    clock: time.clock,
    monotonic: time.monotonic,
    scheduler: time.scheduler,
    lifecycle: fakeLifecycle,
    calendar: () => calendar,
    time,
    fakeLifecycle,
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
    setNow: (instant) => time.setWall(instant),
    setTimeZone: (zone) => {
      calendar = zoneCalendar(zone);
    },
    failOpen: (fail) => {
      shouldFail = fail;
    },
    holdOpen: () => {
      let settle: (fail: boolean) => void = () => undefined;
      const held = new Promise<boolean>((resolve) => {
        settle = resolve;
      });
      gate = held.then((fail) => {
        gate = null;
        if (fail) {
          throw new Error('disk I/O error');
        }
      });
      return { release: () => settle(false), fail: () => settle(true) };
    },
    openCount: () => opens,
    deleteCount: () => deletes,
  };
}
