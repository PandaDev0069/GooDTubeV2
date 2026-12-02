import {
  evaluateAccess,
  nextAllowedTime,
  STORAGE_UNAVAILABLE,
  type AccessInput,
} from '@/features/wellbeing/domain/access';
import {
  DEFAULT_DAILY_LIMIT,
  isLimitReached,
  parseLimitMinutes,
  remainingMs,
  usedFraction,
} from '@/features/wellbeing/domain/dailyLimit';
import type { BlockedWindow } from '@/features/wellbeing/domain/schedule';

import { at, zoneCalendar } from '../../support/zoneCalendar';

const tokyo = zoneCalendar('Asia/Tokyo');
const newYork = zoneCalendar('America/New_York');
const MINUTE = 60_000;
const ALL_DAYS = 0b111_1111;

const tokyoTime = (day: number, time: string) =>
  at(`2026-12-${String(day).padStart(2, '0')}T${time}:00+09:00`);

function input(overrides: Partial<AccessInput> = {}): AccessInput {
  return {
    now: tokyoTime(7, '12:00'),
    dailyLimit: { enabled: false, minutes: 60 },
    windows: [],
    usedTodayMs: 0,
    calendar: tokyo,
    ...overrides,
  };
}

const period = (
  id: number,
  weekdayMask: number,
  startMinute: number,
  endMinute: number,
): BlockedWindow => ({ id, enabled: true, weekdayMask, startMinute, endMinute });

describe('daily limit', () => {
  const limit = { enabled: true, minutes: 30 };

  it('defaults to disabled', () => {
    expect(DEFAULT_DAILY_LIMIT.enabled).toBe(false);
  });

  it('computes remaining time and never goes negative', () => {
    expect(remainingMs(limit, 10 * MINUTE)).toBe(20 * MINUTE);
    expect(remainingMs(limit, 45 * MINUTE)).toBe(0);
    expect(remainingMs(limit, -5)).toBe(30 * MINUTE);
    expect(remainingMs({ ...limit, enabled: false }, 10 * MINUTE)).toBeNull();
  });

  it('is reached exactly at the limit', () => {
    expect(isLimitReached(limit, 30 * MINUTE - 1)).toBe(false);
    expect(isLimitReached(limit, 30 * MINUTE)).toBe(true);
    expect(isLimitReached({ ...limit, enabled: false }, 999 * MINUTE)).toBe(false);
  });

  it('reports progress between 0 and 1', () => {
    expect(usedFraction(limit, 15 * MINUTE)).toBe(0.5);
    expect(usedFraction(limit, 90 * MINUTE)).toBe(1);
    expect(usedFraction({ ...limit, enabled: false }, 1)).toBeNull();
  });

  it('parses 1–1440 whole minutes only', () => {
    expect(parseLimitMinutes('1')).toBe(1);
    expect(parseLimitMinutes(' 1440 ')).toBe(1440);
    for (const bad of ['0', '1441', '-5', '1.5', '', 'abc', '1e3', '٣']) {
      expect(parseLimitMinutes(bad)).toBeNull();
    }
  });
});

describe('access decision', () => {
  it('allows browsing without restrictions', () => {
    expect(evaluateAccess(input())).toEqual({
      allowed: true,
      remainingMs: null,
      nextScheduleStart: null,
    });
  });

  it('reports remaining time and the next blocked period while allowed', () => {
    const decision = evaluateAccess(
      input({
        dailyLimit: { enabled: true, minutes: 60 },
        usedTodayMs: 15 * MINUTE,
        windows: [period(1, ALL_DAYS, 20 * 60, 22 * 60)],
      }),
    );
    expect(decision).toEqual({
      allowed: true,
      remainingMs: 45 * MINUTE,
      nextScheduleStart: tokyoTime(7, '20:00'),
    });
  });

  it('blocks by schedule until the period ends', () => {
    const decision = evaluateAccess(
      input({ now: tokyoTime(7, '07:30'), windows: [period(1, 1, 7 * 60, 9 * 60)] }),
    );
    expect(decision).toEqual({
      allowed: false,
      reasons: ['schedule'],
      nextAllowedAt: tokyoTime(7, '09:00'),
    });
  });

  it('blocks at the limit until the next local midnight', () => {
    const decision = evaluateAccess(
      input({ dailyLimit: { enabled: true, minutes: 60 }, usedTodayMs: 60 * MINUTE }),
    );
    expect(decision).toEqual({
      allowed: false,
      reasons: ['limit'],
      nextAllowedAt: tokyoTime(8, '00:00'),
    });
  });

  it('lists both reasons and waits for both to clear', () => {
    const decision = evaluateAccess(
      input({
        now: tokyoTime(7, '23:30'),
        dailyLimit: { enabled: true, minutes: 1 },
        usedTodayMs: MINUTE,
        // Monday 23:00 → Tuesday 01:00
        windows: [period(1, 1, 23 * 60, 60)],
      }),
    );
    expect(decision).toEqual({
      allowed: false,
      reasons: ['schedule', 'limit'],
      nextAllowedAt: tokyoTime(8, '01:00'),
    });
  });

  it('skips past a period that begins at midnight after the limit resets', () => {
    const next = nextAllowedTime(
      input({
        now: tokyoTime(7, '21:00'),
        dailyLimit: { enabled: true, minutes: 30 },
        usedTodayMs: 30 * MINUTE,
        windows: [period(1, 1 << 1, 0, 6 * 60)], // Tuesday 00:00–06:00
      }),
    );
    expect(next).toBe(tokyoTime(8, '06:00'));
  });

  it('returns no next time when periods cover every hour', () => {
    const windows = [period(1, ALL_DAYS, 0, 12 * 60), period(2, ALL_DAYS, 12 * 60, 0)];
    expect(evaluateAccess(input({ windows }))).toEqual({
      allowed: false,
      reasons: ['schedule'],
      nextAllowedAt: null,
    });
  });

  it('is allowed again exactly at the next allowed time', () => {
    const windows = [period(1, 1, 7 * 60, 9 * 60)];
    const blockedDecision = evaluateAccess(input({ now: tokyoTime(7, '08:00'), windows }));
    expect(blockedDecision.allowed).toBe(false);
    if (!blockedDecision.allowed && blockedDecision.nextAllowedAt !== null) {
      expect(evaluateAccess(input({ now: blockedDecision.nextAllowedAt, windows })).allowed).toBe(
        true,
      );
    }
  });

  it('applies a shortened limit immediately', () => {
    const used = 40 * MINUTE;
    expect(
      evaluateAccess(input({ dailyLimit: { enabled: true, minutes: 60 }, usedTodayMs: used }))
        .allowed,
    ).toBe(true);
    expect(
      evaluateAccess(input({ dailyLimit: { enabled: true, minutes: 30 }, usedTodayMs: used }))
        .allowed,
    ).toBe(false);
  });

  it('resets at local midnight across a DST day', () => {
    // New York, 2026-03-08 has 23 hours; the limit resets at the next local midnight.
    const decision = evaluateAccess({
      now: at('2026-03-08T12:00:00-04:00'),
      dailyLimit: { enabled: true, minutes: 10 },
      usedTodayMs: 10 * MINUTE,
      windows: [],
      calendar: newYork,
    });
    expect(decision).toEqual({
      allowed: false,
      reasons: ['limit'],
      nextAllowedAt: at('2026-03-09T00:00:00-04:00'),
    });
  });

  it('follows a time-zone change: midnight is taken from the current zone', () => {
    const now = at('2026-12-07T12:00:00+09:00'); // Tokyo noon = New York 22:00 the day before
    const base = {
      now,
      dailyLimit: { enabled: true, minutes: 1 },
      usedTodayMs: MINUTE,
      windows: [],
    };
    const inTokyo = evaluateAccess({ ...base, calendar: tokyo });
    const inNewYork = evaluateAccess({ ...base, calendar: newYork });
    expect(!inTokyo.allowed && inTokyo.nextAllowedAt).toBe(at('2026-12-08T00:00:00+09:00'));
    expect(!inNewYork.allowed && inNewYork.nextAllowedAt).toBe(at('2026-12-07T00:00:00-05:00'));
  });

  it('fails closed when storage is unavailable', () => {
    expect(STORAGE_UNAVAILABLE).toEqual({
      allowed: false,
      reasons: ['storage'],
      nextAllowedAt: null,
    });
  });
});
