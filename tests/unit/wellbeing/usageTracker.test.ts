import {
  createUsageRepository,
  type UsageRepository,
} from '@/features/wellbeing/repositories/usageRepository';
import {
  createUsageTracker,
  MAX_OBSERVATION_GAP_MS,
  type UsageTracker,
} from '@/features/wellbeing/tracking/usageTracker';
import { openAppDatabase } from '@/storage/appDatabase';
import type { SqlDatabase } from '@/storage/sqlDatabase';

import { createFakeTime, type FakeTime } from '../../support/fakeTime';
import { openNodeConnection } from '../../support/nodeSqlite';
import { zoneCalendar } from '../../support/zoneCalendar';

const TOKYO = zoneCalendar('Asia/Tokyo');
const MONDAY_NOON = Date.parse('2026-12-07T12:00:00+09:00');

let db: SqlDatabase;
let repo: UsageRepository;
let time: FakeTime;
let tracker: UsageTracker;
let failWrites: boolean;

/** Repository whose writes can fail before or after committing (the reply is lost). */
function wrap(real: UsageRepository) {
  const control = { failBefore: false, failAfterCommit: false };
  const wrapped: UsageRepository = {
    ...real,
    recordCheckpoint: async (checkpoint) => {
      if (control.failBefore) {
        throw new Error('SQLITE_IOERR: simulated');
      }
      const result = await real.recordCheckpoint(checkpoint);
      if (control.failAfterCommit) {
        control.failAfterCommit = false;
        throw new Error('reply lost after commit');
      }
      return result;
    },
  };
  return { wrapped, control };
}

let control: { failBefore: boolean; failAfterCommit: boolean };

beforeEach(async () => {
  failWrites = false;
  db = await openAppDatabase(async () =>
    openNodeConnection({ failWhen: (sql) => failWrites && /usage_sessions|daily_usage/.test(sql) }),
  );
  const wrapped = wrap(createUsageRepository(db));
  repo = wrapped.wrapped;
  control = wrapped.control;
  time = createFakeTime(MONDAY_NOON);
  tracker = createUsageTracker({
    clock: time.clock,
    monotonic: time.monotonic,
    calendar: () => TOKYO,
    usage: () => repo,
  });
  await tracker.initialize();
});

afterEach(async () => {
  await db.close();
});

async function stored(date = '2026-12-07'): Promise<number> {
  const rows = await createUsageRepository(db).getDailyUsage(date, date);
  return rows[0]?.usedMs ?? 0;
}

async function openSessions(): Promise<number> {
  const row = (await db.getFirst(
    'SELECT COUNT(*) AS n FROM usage_sessions WHERE ended_at IS NULL',
  )) as { n: number };
  return row.n;
}

describe('usage tracker (M5.1)', () => {
  it('counts monotonic elapsed time and saves it when counting stops', async () => {
    await tracker.setCounting(true);
    time.suspend(12_345);
    expect(await tracker.usedMs('2026-12-07')).toBe(12_345);
    expect(await stored()).toBe(0);
    await tracker.setCounting(false);
    expect(await stored()).toBe(12_345);
    expect(await openSessions()).toBe(0);
    expect(tracker.unsavedMs()).toBe(0);
  });

  it('does not depend on how often it is observed', async () => {
    await tracker.setCounting(true);
    // Irregular observations: 1 ms, 999 ms, 4.5 s, 17 s.
    for (const step of [1, 999, 4_500, 17_000]) {
      time.suspend(step);
      await tracker.usedMs('2026-12-07');
    }
    await tracker.flush();
    expect(await stored()).toBe(22_500);
  });

  it('keeps fractions of a millisecond instead of dropping them', async () => {
    await tracker.setCounting(true);
    for (let index = 0; index < 1_000; index += 1) {
      time.suspend(0.25);
      await tracker.usedMs('2026-12-07');
    }
    expect(await tracker.usedMs('2026-12-07')).toBe(250);
  });

  it('does not count a gap longer than the observation limit (unknown time)', async () => {
    await tracker.setCounting(true);
    time.suspend(4_000);
    await tracker.flush();
    time.suspend(MAX_OBSERVATION_GAP_MS + 1);
    await tracker.flush();
    time.suspend(3_000);
    await tracker.setCounting(false);
    expect(await stored()).toBe(7_000);
  });

  it('ignores wall-clock changes for durations', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    time.shiftWall(2 * 60 * 60 * 1000); // clock set forward two hours
    time.suspend(5_000);
    await tracker.setCounting(false);
    expect(await stored()).toBe(10_000);
  });

  it('keeps saving after the wall clock is set back before the session start', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    await tracker.flush();
    time.shiftWall(-3 * 60 * 60 * 1000);
    time.suspend(5_000);
    await tracker.flush();
    expect(tracker.health()).toBe('ok');
    await tracker.setCounting(false);
    expect(await stored()).toBe(10_000);
  });

  it('splits an interval across local midnight', async () => {
    time.setWall(Date.parse('2026-12-07T23:59:58+09:00'));
    await tracker.setCounting(true);
    time.suspend(5_000);
    await tracker.setCounting(false);
    expect(await stored('2026-12-07')).toBe(2_000);
    expect(await stored('2026-12-08')).toBe(3_000);
  });

  it('ignores repeated start and stop calls', async () => {
    await Promise.all([tracker.setCounting(true), tracker.setCounting(true)]);
    time.suspend(3_000);
    await Promise.all([tracker.setCounting(false), tracker.setCounting(false)]);
    await tracker.setCounting(false);
    expect(await stored()).toBe(3_000);
    const sessions = (await db.getFirst('SELECT COUNT(*) AS n FROM usage_sessions')) as {
      n: number;
    };
    expect(sessions.n).toBe(1);
  });

  it('times a stop from the call, not from when queued writes finish', async () => {
    await tracker.setCounting(true);
    time.suspend(2_000);
    const flushing = tracker.flush();
    const stopping = tracker.setCounting(false);
    time.suspend(20_000); // the queue is busy while time passes (for example, the app is suspended)
    await Promise.all([flushing, stopping]);
    expect(await stored()).toBe(2_000);
  });

  it('keeps unsaved time after a failed write and saves it later exactly once', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    control.failBefore = true;
    await tracker.flush();
    expect(tracker.health()).toBe('write-failed');
    expect(tracker.unsavedMs()).toBe(5_000);
    expect(await tracker.usedMs('2026-12-07')).toBe(5_000);
    control.failBefore = false;
    time.suspend(5_000);
    await tracker.flush();
    expect(tracker.health()).toBe('ok');
    expect(await stored()).toBe(10_000);
  });

  it('does not count a checkpoint twice when its reply was lost after the commit', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    control.failAfterCommit = true;
    await tracker.flush();
    expect(tracker.health()).toBe('write-failed');
    expect(await stored()).toBe(5_000); // committed, but the tracker could not know
    time.suspend(1_000);
    await tracker.flush(); // resends the same checkpoint (duplicate), then the new second
    expect(tracker.health()).toBe('ok');
    expect(await stored()).toBe(6_000);
    expect(await tracker.usedMs('2026-12-07')).toBe(6_000);
  });

  it('reports a failed SQL write and recovers', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    failWrites = true;
    await tracker.flush();
    expect(tracker.health()).toBe('write-failed');
    failWrites = false;
    await tracker.setCounting(false);
    expect(await stored()).toBe(5_000);
    expect(tracker.health()).toBe('ok');
  });

  it('discards time before clearing usage and keeps counting afterwards', async () => {
    await tracker.setCounting(true);
    time.suspend(6_000);
    await tracker.flush();
    time.suspend(2_000);
    await tracker.clearUsage();
    expect(await tracker.usedMs('2026-12-07')).toBe(0);
    time.suspend(3_000);
    await tracker.setCounting(false);
    expect(await stored()).toBe(3_000);
    expect(await openSessions()).toBe(0);
  });

  it('re-creates a session that disappeared without losing or doubling time', async () => {
    await tracker.setCounting(true);
    time.suspend(4_000);
    await tracker.flush();
    // Another writer removed the session row (simulates clearing outside the tracker).
    await db.run('DELETE FROM usage_sessions');
    time.suspend(3_000);
    await tracker.flush();
    expect(tracker.health()).toBe('ok');
    expect(await stored()).toBe(7_000);
  });

  it('closes a session left open by a killed process at its last checkpoint', async () => {
    await tracker.setCounting(true);
    time.suspend(5_000);
    await tracker.flush();
    time.suspend(3_000); // measured but never saved: the process dies here
    const next = createUsageTracker({
      clock: time.clock,
      monotonic: time.monotonic,
      calendar: () => TOKYO,
      usage: () => repo,
    });
    await next.initialize();
    expect(await openSessions()).toBe(0);
    expect(await next.usedMs('2026-12-07')).toBe(5_000);
  });

  it('fails without storage and forgets everything on reset', async () => {
    const offline = createUsageTracker({
      clock: time.clock,
      monotonic: time.monotonic,
      calendar: () => TOKYO,
      usage: () => null,
    });
    await expect(offline.initialize()).rejects.toMatchObject({ code: 'unavailable' });
    await offline.setCounting(true);
    time.suspend(1_000);
    await offline.flush();
    expect(offline.health()).toBe('write-failed');
    await offline.reset();
    expect(offline.unsavedMs()).toBe(0);
    expect(offline.isCounting()).toBe(false);
    expect(offline.health()).toBe('ok');
  });
});
