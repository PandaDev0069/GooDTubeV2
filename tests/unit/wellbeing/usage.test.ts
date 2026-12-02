import {
  allocateUsage,
  isCountingUsage,
  usageSeries,
  type UsageContext,
} from '@/features/wellbeing/domain/usage';

import { at, zoneCalendar } from '../../support/zoneCalendar';

const tokyo = zoneCalendar('Asia/Tokyo');
const newYork = zoneCalendar('America/New_York');

describe('W04: usage split at local midnight', () => {
  it('splits 23:59:58 → 00:00:03 into 2 s and 3 s', () => {
    expect(
      allocateUsage(at('2026-12-07T23:59:58+09:00'), at('2026-12-08T00:00:03+09:00'), tokyo),
    ).toEqual([
      { localDate: '2026-12-07', ms: 2000 },
      { localDate: '2026-12-08', ms: 3000 },
    ]);
  });

  it('keeps a span within one day whole', () => {
    expect(
      allocateUsage(at('2026-12-07T10:00:00+09:00'), at('2026-12-07T10:00:05+09:00'), tokyo),
    ).toEqual([{ localDate: '2026-12-07', ms: 5000 }]);
  });

  it('gives an empty span no allocation and rejects reversed spans', () => {
    expect(allocateUsage(5, 5, tokyo)).toEqual([]);
    expect(() => allocateUsage(6, 5, tokyo)).toThrow(RangeError);
    expect(() => allocateUsage(Number.NaN, 5, tokyo)).toThrow(RangeError);
  });

  it('counts real elapsed time across DST days (23 h and 25 h)', () => {
    const short = allocateUsage(
      at('2026-03-08T00:00:00-05:00'),
      at('2026-03-09T00:00:00-04:00'),
      newYork,
    );
    expect(short).toEqual([{ localDate: '2026-03-08', ms: 23 * 3_600_000 }]);
    const long = allocateUsage(
      at('2026-11-01T00:00:00-04:00'),
      at('2026-11-02T00:00:00-05:00'),
      newYork,
    );
    expect(long).toEqual([{ localDate: '2026-11-01', ms: 25 * 3_600_000 }]);
  });

  it('splits a multi-day span by local dates', () => {
    const allocations = allocateUsage(
      at('2026-12-07T23:00:00+09:00'),
      at('2026-12-09T01:00:00+09:00'),
      tokyo,
    );
    expect(allocations.map((a) => [a.localDate, a.ms / 3_600_000])).toEqual([
      ['2026-12-07', 1],
      ['2026-12-08', 24],
      ['2026-12-09', 1],
    ]);
  });
});

describe('what counts as usage', () => {
  const counting: UsageContext = {
    appActive: true,
    watchFocused: true,
    accessAllowed: true,
    browserMounted: true,
  };

  it('counts only foreground time on the Watch screen while browsing is allowed', () => {
    expect(isCountingUsage(counting)).toBe(true);
    expect(isCountingUsage({ ...counting, appActive: false })).toBe(false); // background
    expect(isCountingUsage({ ...counting, watchFocused: false })).toBe(false); // Usage/Settings
    expect(isCountingUsage({ ...counting, accessAllowed: false })).toBe(false); // blocked screen
    expect(isCountingUsage({ ...counting, browserMounted: false })).toBe(false);
  });
});

describe('seven-day series', () => {
  it('fills days without records with zero, oldest first', () => {
    expect(
      usageSeries(
        [
          { localDate: '2026-12-07', usedMs: 5 },
          { localDate: '2026-12-01', usedMs: 9 }, // outside the window
        ],
        { year: 2026, month: 12, day: 7 },
        3,
      ),
    ).toEqual([
      { localDate: '2026-12-05', usedMs: 0 },
      { localDate: '2026-12-06', usedMs: 0 },
      { localDate: '2026-12-07', usedMs: 5 },
    ]);
  });
});
