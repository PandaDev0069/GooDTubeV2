import {
  createCalendar,
  startOfLocalDay,
  startOfNextLocalDay,
} from '@/features/wellbeing/domain/calendar';
import {
  addDays,
  compareLocalDates,
  daysBetween,
  formatLocalDate,
  isSameLocalDate,
  parseLocalDate,
  weekdayOf,
} from '@/features/wellbeing/domain/localDate';
import { createDeviceCalendar } from '@/features/wellbeing/state/deviceCalendar';

import { at, zoneCalendar } from '../../support/zoneCalendar';

const newYork = zoneCalendar('America/New_York');
const tokyo = zoneCalendar('Asia/Tokyo');

describe('local dates', () => {
  it('formats and strictly parses YYYY-MM-DD', () => {
    expect(formatLocalDate({ year: 2026, month: 3, day: 8 })).toBe('2026-03-08');
    expect(parseLocalDate('2026-02-28')).toEqual({ year: 2026, month: 2, day: 28 });
    expect(parseLocalDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    for (const bad of ['2026-02-29', '2026-13-01', '2026-00-10', '2026-1-01', '26-01-01', '']) {
      expect(parseLocalDate(bad)).toBeNull();
    }
    expect(parseLocalDate('0000-01-01')).toBeNull();
  });

  it('adds days across months, years and leap days', () => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(addDays({ year: 2028, month: 3, day: 1 }, -1)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
    expect(daysBetween({ year: 2026, month: 12, day: 1 }, { year: 2027, month: 1, day: 1 })).toBe(
      31,
    );
  });

  it('numbers weekdays from Monday = 0 to Sunday = 6', () => {
    expect(weekdayOf({ year: 2026, month: 12, day: 7 })).toBe(0);
    expect(weekdayOf({ year: 2026, month: 12, day: 11 })).toBe(4);
    expect(weekdayOf({ year: 2026, month: 12, day: 13 })).toBe(6);
  });

  it('compares dates', () => {
    const a = { year: 2026, month: 12, day: 7 };
    expect(compareLocalDates(a, addDays(a, 1))).toBeLessThan(0);
    expect(isSameLocalDate(a, { ...a })).toBe(true);
  });
});

describe('time-zone calendar', () => {
  it('reads local wall time in a fixed-offset zone', () => {
    expect(tokyo.toLocal(at('2026-12-07T00:30:00Z'))).toEqual({
      date: { year: 2026, month: 12, day: 7 },
      minuteOfDay: 9 * 60 + 30,
    });
    expect(tokyo.toInstant({ year: 2026, month: 12, day: 7 }, 9 * 60 + 30)).toBe(
      at('2026-12-07T00:30:00Z'),
    );
  });

  it('maps a skipped wall time (spring forward) to the transition instant', () => {
    const date = { year: 2026, month: 3, day: 8 };
    // 02:30 does not exist in New York on 2026-03-08; clocks jump 02:00 → 03:00 at 07:00Z.
    expect(newYork.toInstant(date, 2 * 60 + 30)).toBe(at('2026-03-08T07:00:00Z'));
    expect(newYork.toInstant(date, 3 * 60)).toBe(at('2026-03-08T07:00:00Z'));
    expect(newYork.toInstant(date, 60 + 59)).toBe(at('2026-03-08T06:59:00Z'));
  });

  it('maps a repeated wall time (fall back) to the earlier instant', () => {
    const date = { year: 2026, month: 11, day: 1 };
    expect(newYork.toInstant(date, 60 + 30)).toBe(at('2026-11-01T05:30:00Z'));
    // Both passes read 01:30 locally.
    expect(newYork.toLocal(at('2026-11-01T05:30:00Z')).minuteOfDay).toBe(90);
    expect(newYork.toLocal(at('2026-11-01T06:30:00Z')).minuteOfDay).toBe(90);
  });

  it('handles 30-minute DST shifts', () => {
    const lordHowe = zoneCalendar('Australia/Lord_Howe');
    const date = { year: 2026, month: 10, day: 4 };
    expect(lordHowe.toInstant(date, 2 * 60 + 15)).toBe(at('2026-10-03T15:30:00Z'));
    expect(lordHowe.toInstant(date, 2 * 60 + 30)).toBe(at('2026-10-03T15:30:00Z'));
  });

  it('finds the start of a day whose midnight is skipped', () => {
    const santiago = zoneCalendar('America/Santiago');
    // 2026-09-06: 00:00 → 01:00 at 04:00Z, so the day starts at local 01:00.
    const dayStart = santiago.toInstant({ year: 2026, month: 9, day: 6 }, 0);
    expect(dayStart).toBe(at('2026-09-06T04:00:00Z'));
    expect(santiago.toLocal(dayStart)).toEqual({
      date: { year: 2026, month: 9, day: 6 },
      minuteOfDay: 60,
    });
    expect(startOfNextLocalDay(santiago, at('2026-09-05T20:00:00Z'))).toBe(dayStart);
  });

  it('gives local day boundaries for normal, short and long days', () => {
    expect(startOfLocalDay(newYork, at('2026-03-08T15:00:00Z'))).toBe(at('2026-03-08T05:00:00Z'));
    const shortDay =
      startOfNextLocalDay(newYork, at('2026-03-08T15:00:00Z')) - at('2026-03-08T05:00:00Z');
    expect(shortDay).toBe(23 * 3_600_000);
    const longDay =
      startOfNextLocalDay(newYork, at('2026-11-01T15:00:00Z')) -
      startOfLocalDay(newYork, at('2026-11-01T15:00:00Z'));
    expect(longDay).toBe(25 * 3_600_000);
  });

  it('builds a calendar from any offset function', () => {
    const plusNine = createCalendar(() => 540);
    expect(plusNine.toLocal(0)).toEqual({
      date: { year: 1970, month: 1, day: 1 },
      minuteOfDay: 540,
    });
  });

  it('device calendar agrees with JavaScript Date in the machine zone', () => {
    const device = createDeviceCalendar();
    const instant = at('2026-12-07T10:15:00Z');
    const date = new Date(instant);
    expect(device.toLocal(instant)).toEqual({
      date: { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() },
      minuteOfDay: date.getHours() * 60 + date.getMinutes(),
    });
    const local = device.toLocal(instant);
    expect(device.toInstant(local.date, local.minuteOfDay)).toBe(instant);
  });

  it('device calendar follows a device time-zone change at the next calendar (M6.2)', () => {
    let zone = 'Europe/London';
    const instant = at('2026-12-03T04:36:00Z');
    expect(createDeviceCalendar(() => zone).toLocal(instant).minuteOfDay).toBe(4 * 60 + 36);
    zone = 'Asia/Tokyo';
    expect(createDeviceCalendar(() => zone).toLocal(instant).minuteOfDay).toBe(13 * 60 + 36);
  });

  it('device calendar falls back to the runtime zone without a usable device zone', () => {
    const instant = at('2026-12-07T10:15:00Z');
    const date = new Date(instant);
    const expected = date.getHours() * 60 + date.getMinutes();
    expect(createDeviceCalendar(() => null).toLocal(instant).minuteOfDay).toBe(expected);
    expect(createDeviceCalendar(() => 'Not/A_Zone').toLocal(instant).minuteOfDay).toBe(expected);
  });
});
