import {
  cacheAtQuarterHours,
  readDeviceTimeZone,
  zoneOffsetFor,
  type ZoneOffset,
} from '@/platform/timeZone';

import { at } from '../../support/zoneCalendar';

function offsetOf(zone: string): ZoneOffset {
  const offset = zoneOffsetFor(zone);
  if (offset === null) {
    throw new Error(`unsupported ${zone}`);
  }
  return offset;
}

describe('device time zone (M6.2)', () => {
  it('reads the current zone from Intl', () => {
    const zone = readDeviceTimeZone();
    expect(zone).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('returns null when Intl reports no zone or fails', () => {
    const resolved = jest
      .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
      .mockReturnValueOnce({ timeZone: '' } as Intl.ResolvedDateTimeFormatOptions)
      .mockImplementationOnce(() => {
        throw new Error('no Intl');
      });
    expect(readDeviceTimeZone()).toBeNull();
    expect(readDeviceTimeZone()).toBeNull();
    resolved.mockRestore();
  });

  it('gives fixed offsets, including quarter-hour zones', () => {
    expect(offsetOf('Asia/Tokyo')(at('2026-12-03T04:36:00Z'))).toBe(540);
    expect(offsetOf('Europe/London')(at('2026-12-03T04:36:00Z'))).toBe(0);
    expect(offsetOf('Asia/Kathmandu')(at('2026-12-03T04:36:00Z'))).toBe(345);
    expect(offsetOf('America/St_Johns')(at('2026-12-03T04:36:00Z'))).toBe(-210);
  });

  it('changes offset exactly at DST transitions', () => {
    const newYork = offsetOf('America/New_York');
    expect(newYork(at('2026-03-08T06:59:59.999Z'))).toBe(-300);
    expect(newYork(at('2026-03-08T07:00:00Z'))).toBe(-240);
    expect(newYork(at('2026-11-01T05:59:59.999Z'))).toBe(-240);
    expect(newYork(at('2026-11-01T06:00:00Z'))).toBe(-300);
    const lordHowe = offsetOf('Australia/Lord_Howe');
    expect(lordHowe(at('2026-10-03T15:29:59.999Z'))).toBe(630);
    expect(lordHowe(at('2026-10-03T15:30:00Z'))).toBe(660);
    const chatham = offsetOf('Pacific/Chatham');
    expect(chatham(at('2026-09-26T13:59:59.999Z'))).toBe(765);
    expect(chatham(at('2026-09-26T14:00:00Z'))).toBe(825);
  });

  it('returns null for a zone the platform does not support', () => {
    expect(zoneOffsetFor('Not/A_Zone')).toBeNull();
  });

  it('reuses one offset function per zone', () => {
    expect(zoneOffsetFor('Asia/Tokyo')).toBe(zoneOffsetFor('Asia/Tokyo'));
  });
});

describe('quarter-hour cache', () => {
  // A made-up zone whose offset changes at an instant that is not on a quarter hour.
  const transition = at('2026-12-03T10:07:13.500Z');
  const makeExact = () => {
    const exact = jest.fn((instant: number) => (instant < transition ? 60 : 120));
    return { exact, cached: cacheAtQuarterHours(exact) };
  };

  it('is exact around a transition at any moment', () => {
    const { cached } = makeExact();
    expect(cached(transition - 1)).toBe(60);
    expect(cached(transition)).toBe(120);
    expect(cached(at('2026-12-03T10:00:00Z'))).toBe(60);
    expect(cached(at('2026-12-03T10:14:59.999Z'))).toBe(120);
    expect(cached(at('2026-12-03T10:15:00Z'))).toBe(120);
  });

  it('answers repeated lookups away from transitions from the cache', () => {
    const { exact, cached } = makeExact();
    for (let minute = 0; minute < 15; minute += 1) {
      expect(cached(at('2026-12-03T12:00:00Z') + minute * 60_000)).toBe(120);
    }
    expect(exact).toHaveBeenCalledTimes(2);
  });

  it('keeps its size bounded', () => {
    const { exact, cached } = makeExact();
    const start = at('2027-01-01T00:00:00Z');
    for (let quarter = 0; quarter < 5000; quarter += 1) {
      cached(start + quarter * 15 * 60_000);
    }
    const calls = exact.mock.calls.length;
    cached(start);
    expect(exact.mock.calls.length).toBeGreaterThan(calls);
  });
});
