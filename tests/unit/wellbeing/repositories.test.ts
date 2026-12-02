import { allocateUsage } from '@/features/wellbeing/domain/usage';
import {
  createWellbeingRepositories,
  type WellbeingRepositories,
} from '@/features/wellbeing/repositories';
import { openAppDatabase } from '@/storage/appDatabase';
import type { SqlDatabase } from '@/storage/sqlDatabase';

import { openNodeConnection, type NodeConnectionOptions } from '../../support/nodeSqlite';
import { at, zoneCalendar } from '../../support/zoneCalendar';

let db: SqlDatabase;
let repos: WellbeingRepositories;

async function setup(options: NodeConnectionOptions = {}) {
  db = await openAppDatabase(async () => openNodeConnection(options));
  repos = createWellbeingRepositories(db);
}

beforeEach(async () => {
  await setup();
});

afterEach(async () => {
  await db.close().catch(() => undefined);
});

const morning = { enabled: true, weekdayMask: 0b1, startMinute: 7 * 60, endMinute: 9 * 60 };

describe('settings repository', () => {
  it('returns the default: limit disabled, 60 minutes', async () => {
    await expect(repos.settings.getDailyLimit()).resolves.toEqual({ enabled: false, minutes: 60 });
  });

  it('persists the daily limit', async () => {
    await repos.settings.saveDailyLimit({ enabled: true, minutes: 1 });
    await expect(repos.settings.getDailyLimit()).resolves.toEqual({ enabled: true, minutes: 1 });
    await repos.settings.saveDailyLimit({ enabled: false, minutes: 1440 });
    await expect(repos.settings.getDailyLimit()).resolves.toEqual({
      enabled: false,
      minutes: 1440,
    });
  });

  it.each([0, 1441, 1.5, Number.NaN])('rejects %p minutes without writing', async (minutes) => {
    await expect(repos.settings.saveDailyLimit({ enabled: true, minutes })).rejects.toMatchObject({
      code: 'invalid-input',
    });
    await expect(repos.settings.getDailyLimit()).resolves.toEqual({ enabled: false, minutes: 60 });
  });

  it('reports a missing settings row as invalid data', async () => {
    await db.run('DELETE FROM app_settings');
    await expect(repos.settings.getDailyLimit()).rejects.toMatchObject({ code: 'invalid-data' });
    await expect(
      repos.settings.saveDailyLimit({ enabled: true, minutes: 5 }),
    ).rejects.toMatchObject({ code: 'invalid-data' });
  });

  it('enforces the range in the schema as well', async () => {
    await expect(db.run('UPDATE app_settings SET daily_limit_minutes = 0')).rejects.toThrow(
      /CHECK constraint/,
    );
  });
});

describe('schedule repository (CRUD)', () => {
  it('creates, lists, updates, toggles and deletes blocked periods', async () => {
    const created = await repos.schedules.create(morning);
    const second = await repos.schedules.create({
      enabled: false,
      weekdayMask: 0b10000,
      startMinute: 23 * 60,
      endMinute: 2 * 60,
    });
    expect(created).toEqual({ id: expect.any(Number), ...morning });
    expect(await repos.schedules.list()).toEqual([created, second]);

    const updated = await repos.schedules.update(created.id, { ...morning, endMinute: 10 * 60 });
    expect(updated.endMinute).toBe(600);
    await repos.schedules.setEnabled(second.id, true);
    expect((await repos.schedules.list()).map((w) => [w.endMinute, w.enabled])).toEqual([
      [600, true],
      [120, true],
    ]);

    await repos.schedules.remove(created.id);
    expect((await repos.schedules.list()).map((w) => w.id)).toEqual([second.id]);
  });

  it('stores only the period fields', async () => {
    const created = await repos.schedules.create({
      ...morning,
      extra: 'ignored',
    } as typeof morning);
    expect(Object.keys(created).sort()).toEqual(
      ['enabled', 'endMinute', 'id', 'startMinute', 'weekdayMask'].sort(),
    );
  });

  it.each([
    ['no weekdays', { ...morning, weekdayMask: 0 }],
    ['start = end', { ...morning, endMinute: morning.startMinute }],
    ['end out of range', { ...morning, endMinute: 1440 }],
    ['non-boolean enabled', { ...morning, enabled: 1 as unknown as boolean }],
  ])('rejects %s', async (_label, input) => {
    await expect(repos.schedules.create(input)).rejects.toMatchObject({ code: 'invalid-input' });
    expect(await repos.schedules.list()).toEqual([]);
  });

  it('reports changes to a missing period as not found', async () => {
    await expect(repos.schedules.update(999, morning)).rejects.toMatchObject({ code: 'not-found' });
    await expect(repos.schedules.setEnabled(999, true)).rejects.toMatchObject({
      code: 'not-found',
    });
    await expect(repos.schedules.remove(999)).rejects.toMatchObject({ code: 'not-found' });
    await expect(repos.schedules.remove(0)).rejects.toMatchObject({ code: 'invalid-input' });
  });

  it('reports a corrupted stored row as invalid data', async () => {
    await db.exec('PRAGMA ignore_check_constraints = ON');
    await db.run(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 0, 1, 2)',
    );
    await expect(repos.schedules.list()).rejects.toMatchObject({ code: 'invalid-data' });
  });
});

describe('usage repository', () => {
  const tokyo = zoneCalendar('Asia/Tokyo');

  it('aggregates checkpoints into daily totals, split at midnight', async () => {
    const start = at('2026-12-07T23:59:50+09:00');
    const session = await repos.usage.startSession(start);
    await repos.usage.recordCheckpoint({
      sessionId: session,
      sequence: 1,
      checkpointAt: start + 8000,
      allocations: allocateUsage(start, start + 8000, tokyo),
    });
    await repos.usage.recordCheckpoint({
      sessionId: session,
      sequence: 2,
      checkpointAt: start + 13_000,
      allocations: allocateUsage(start + 8000, start + 13_000, tokyo),
    });
    expect(await repos.usage.getDailyUsage('2026-12-01', '2026-12-31')).toEqual([
      { localDate: '2026-12-07', usedMs: 10_000 },
      { localDate: '2026-12-08', usedMs: 3000 },
    ]);
    expect(await db.getFirst('SELECT counted_ms, last_sequence FROM usage_sessions')).toEqual({
      counted_ms: 13_000,
      last_sequence: 2,
    });
  });

  it('ignores a repeated checkpoint so time is never counted twice', async () => {
    const session = await repos.usage.startSession(1000);
    const checkpoint = {
      sessionId: session,
      sequence: 1,
      checkpointAt: 6000,
      allocations: [{ localDate: '2026-12-07', ms: 5000 }],
    };
    await expect(repos.usage.recordCheckpoint(checkpoint)).resolves.toBe('applied');
    await expect(repos.usage.recordCheckpoint(checkpoint)).resolves.toBe('duplicate');
    expect(await repos.usage.getDailyUsage('2026-12-07', '2026-12-07')).toEqual([
      { localDate: '2026-12-07', usedMs: 5000 },
    ]);
  });

  it('writes nothing when part of a checkpoint fails', async () => {
    await setup({
      failWhen: (sql) => sql.includes('UPDATE usage_sessions') && sql.includes('counted_ms'),
    });
    const session = await repos.usage.startSession(1000);
    await expect(
      repos.usage.recordCheckpoint({
        sessionId: session,
        sequence: 1,
        checkpointAt: 6000,
        allocations: [{ localDate: '2026-12-07', ms: 5000 }],
      }),
    ).rejects.toMatchObject({ code: 'query-failed' });
    expect(await repos.usage.getDailyUsage('2026-12-07', '2026-12-07')).toEqual([]);
  });

  it('rejects invalid checkpoints and checkpoints for ended or missing sessions', async () => {
    const session = await repos.usage.startSession(1000);
    const base = { sessionId: session, sequence: 1, checkpointAt: 2000, allocations: [] };
    await expect(
      repos.usage.recordCheckpoint({ ...base, allocations: [{ localDate: '2026-02-30', ms: 1 }] }),
    ).rejects.toMatchObject({ code: 'invalid-input' });
    await expect(
      repos.usage.recordCheckpoint({ ...base, allocations: [{ localDate: '2026-12-07', ms: -1 }] }),
    ).rejects.toMatchObject({ code: 'invalid-input' });
    await expect(repos.usage.recordCheckpoint({ ...base, sequence: 0 })).rejects.toMatchObject({
      code: 'invalid-input',
    });
    await expect(
      repos.usage.recordCheckpoint({ ...base, checkpointAt: 500 }),
    ).rejects.toMatchObject({
      code: 'invalid-input',
    });
    await expect(repos.usage.recordCheckpoint({ ...base, sessionId: 999 })).rejects.toMatchObject({
      code: 'not-found',
    });
    await repos.usage.endSession(session, 3000);
    await expect(repos.usage.recordCheckpoint(base)).rejects.toMatchObject({
      code: 'invalid-input',
    });
    await expect(repos.usage.endSession(session, 4000)).rejects.toMatchObject({
      code: 'not-found',
    });
    await expect(repos.usage.startSession(-1)).rejects.toMatchObject({ code: 'invalid-input' });
  });

  it('closes interrupted sessions at their last checkpoint without adding time', async () => {
    const session = await repos.usage.startSession(1000);
    await repos.usage.recordCheckpoint({
      sessionId: session,
      sequence: 1,
      checkpointAt: 6000,
      allocations: [{ localDate: '2026-12-07', ms: 5000 }],
    });
    await expect(repos.usage.closeInterruptedSessions()).resolves.toBe(1);
    expect(await db.getFirst('SELECT ended_at, counted_ms FROM usage_sessions')).toEqual({
      ended_at: 6000,
      counted_ms: 5000,
    });
    await expect(repos.usage.closeInterruptedSessions()).resolves.toBe(0);
  });

  it('clamps an end before the last checkpoint (clock set back)', async () => {
    const session = await repos.usage.startSession(1000);
    await repos.usage.recordCheckpoint({
      sessionId: session,
      sequence: 1,
      checkpointAt: 9000,
      allocations: [],
    });
    await repos.usage.endSession(session, 2000);
    expect(await db.getFirst('SELECT ended_at FROM usage_sessions')).toEqual({ ended_at: 9000 });
  });

  it('prunes old closed sessions but keeps daily totals', async () => {
    const old = await repos.usage.startSession(1000);
    await repos.usage.recordCheckpoint({
      sessionId: old,
      sequence: 1,
      checkpointAt: 2000,
      allocations: [{ localDate: '2026-12-01', ms: 1000 }],
    });
    await repos.usage.endSession(old, 2000);
    await repos.usage.startSession(5000); // still open: kept
    await expect(repos.usage.pruneSessions(3000)).resolves.toBe(1);
    expect(await db.getAll('SELECT id FROM usage_sessions')).toHaveLength(1);
    expect(await repos.usage.getDailyUsage('2026-12-01', '2026-12-01')).toHaveLength(1);
  });

  it('clears all usage data together', async () => {
    const session = await repos.usage.startSession(1000);
    await repos.usage.recordCheckpoint({
      sessionId: session,
      sequence: 1,
      checkpointAt: 2000,
      allocations: [{ localDate: '2026-12-07', ms: 1000 }],
    });
    await repos.schedules.create(morning);
    await repos.usage.clearUsage();
    expect(await repos.usage.getDailyUsage('2000-01-01', '2999-12-31')).toEqual([]);
    expect(await db.getAll('SELECT id FROM usage_sessions')).toEqual([]);
    // Settings and schedules are not usage data.
    expect(await repos.schedules.list()).toHaveLength(1);
  });

  it('rejects invalid date ranges', async () => {
    await expect(repos.usage.getDailyUsage('x', '2026-12-07')).rejects.toMatchObject({
      code: 'invalid-input',
    });
  });

  it('reports database failures as storage errors', async () => {
    await setup({ failWhen: (sql) => sql.includes('daily_usage') && sql.startsWith('SELECT') });
    await expect(repos.usage.getDailyUsage('2026-12-01', '2026-12-07')).rejects.toMatchObject({
      code: 'query-failed',
      name: 'StorageError',
    });
  });
});
