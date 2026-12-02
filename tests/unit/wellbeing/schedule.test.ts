import {
  ALL_WEEKDAYS_MASK,
  hasWeekday,
  isOvernight,
  isScheduleBlocked,
  mergeIntervals,
  nextScheduleStart,
  occurrenceOn,
  overlappingWindowIds,
  scheduleBlockEnd,
  toggleWeekday,
  upcomingBlocks,
  validateWindowInput,
  weekdaysInMask,
  type BlockedWindow,
} from '@/features/wellbeing/domain/schedule';

import { at, zoneCalendar } from '../../support/zoneCalendar';

const tokyo = zoneCalendar('Asia/Tokyo');
const newYork = zoneCalendar('America/New_York');

const MON = 1 << 0;
const FRI = 1 << 4;
const SAT = 1 << 5;
const SUN = 1 << 6;

let nextId = 1;
function window(weekdayMask: number, start: string, end: string, enabled = true): BlockedWindow {
  const minute = (text: string) => {
    const [h, m] = text.split(':').map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  return {
    id: nextId++,
    enabled,
    weekdayMask,
    startMinute: minute(start),
    endMinute: minute(end),
  };
}

/** Tokyo wall time on 2026-12-07 (Monday) … 2026-12-13 (Sunday). */
const tokyoTime = (day: number, time: string) =>
  at(`2026-12-${String(day).padStart(2, '0')}T${time}:00+09:00`);

const blocked = (windows: BlockedWindow[], instant: number) =>
  isScheduleBlocked(windows, instant, tokyo);

describe('weekday masks', () => {
  it('maps bits to Monday … Sunday', () => {
    expect(hasWeekday(MON, 0)).toBe(true);
    expect(hasWeekday(MON, 1)).toBe(false);
    expect(weekdaysInMask(FRI | SUN)).toEqual([4, 6]);
    expect(weekdaysInMask(ALL_WEEKDAYS_MASK)).toHaveLength(7);
    expect(toggleWeekday(toggleWeekday(0, 3), 3)).toBe(0);
  });
});

describe('validation', () => {
  it('accepts a valid period', () => {
    expect(validateWindowInput(window(MON, '07:00', '09:00'))).toEqual([]);
    expect(validateWindowInput(window(MON, '23:00', '00:00'))).toEqual([]);
  });

  it('rejects start = end, no weekdays and out-of-range values', () => {
    expect(validateWindowInput(window(MON, '07:00', '07:00'))).toEqual(['same-start-end']);
    expect(validateWindowInput(window(0, '07:00', '08:00'))).toEqual(['no-weekdays']);
    expect(validateWindowInput({ ...window(MON, '07:00', '08:00'), weekdayMask: 128 })).toEqual([
      'invalid-weekdays',
    ]);
    expect(
      validateWindowInput({ enabled: true, weekdayMask: MON, startMinute: 1440, endMinute: -1 }),
    ).toEqual(['invalid-start', 'invalid-end']);
    expect(
      validateWindowInput({ enabled: true, weekdayMask: MON, startMinute: 1.5, endMinute: 60 }),
    ).toEqual(['invalid-start']);
    expect(
      validateWindowInput({
        enabled: true,
        weekdayMask: Number.NaN,
        startMinute: 0,
        endMinute: 60,
      }),
    ).toEqual(['invalid-weekdays']);
  });
});

describe('W02: same-day periods with exact boundaries', () => {
  const windows = [window(MON, '07:00', '09:00'), window(MON, '17:00', '20:00')];

  it.each([
    ['06:59', false],
    ['07:00', true],
    ['08:59', true],
    ['09:00', false],
    ['16:59', false],
    ['17:00', true],
    ['19:59', true],
    ['20:00', false],
  ])('Monday %s blocked = %s', (time, expected) => {
    expect(blocked(windows, tokyoTime(7, time))).toBe(expected);
  });

  it('is blocked until the last millisecond before the end', () => {
    expect(blocked(windows, tokyoTime(7, '09:00') - 1)).toBe(true);
  });

  it('applies only on selected weekdays', () => {
    expect(blocked(windows, tokyoTime(8, '07:30'))).toBe(false); // Tuesday
    expect(blocked(windows, tokyoTime(14, '07:30'))).toBe(true); // next Monday
  });
});

describe('W03: overnight periods recur by their start day', () => {
  const fridayNight = window(FRI, '23:00', '02:00');

  it('is overnight when the end is before the start', () => {
    expect(isOvernight(fridayNight)).toBe(true);
    expect(isOvernight(window(MON, '07:00', '09:00'))).toBe(false);
  });

  it.each([
    [11, '22:59', false],
    [11, '23:00', true],
    [12, '00:00', true],
    [12, '01:59', true],
    [12, '02:00', false],
    // Saturday night is not blocked: the period begins only on Friday.
    [12, '23:30', false],
    [13, '01:00', false],
    // Thursday night → Friday morning is not a Friday start either.
    [11, '01:00', false],
  ])('day %i %s blocked = %s', (day, time, expected) => {
    expect(blocked([fridayNight], tokyoTime(day, time))).toBe(expected);
  });

  it('wraps from Sunday night into Monday', () => {
    const sundayNight = window(SUN, '22:00', '06:00');
    expect(blocked([sundayNight], tokyoTime(13, '22:00'))).toBe(true);
    expect(blocked([sundayNight], tokyoTime(14, '05:59'))).toBe(true);
    expect(blocked([sundayNight], tokyoTime(14, '06:00'))).toBe(false);
  });

  it('ends at midnight when the end is 00:00', () => {
    const evening = window(MON, '22:00', '00:00');
    expect(blocked([evening], tokyoTime(7, '23:59'))).toBe(true);
    expect(blocked([evening], tokyoTime(8, '00:00'))).toBe(false);
  });
});

describe('W03: disabled, overlapping and adjacent periods', () => {
  it('ignores disabled periods', () => {
    expect(blocked([window(MON, '07:00', '09:00', false)], tokyoTime(7, '08:00'))).toBe(false);
  });

  it('treats overlapping periods as a union', () => {
    const windows = [window(MON, '07:00', '09:00'), window(MON, '08:00', '10:00')];
    expect(blocked(windows, tokyoTime(7, '09:30'))).toBe(true);
    expect(scheduleBlockEnd(windows, tokyoTime(7, '07:30'), tokyo, Infinity)).toBe(
      tokyoTime(7, '10:00'),
    );
  });

  it('joins adjacent periods into one block', () => {
    const windows = [window(MON, '07:00', '09:00'), window(MON, '09:00', '11:00')];
    expect(blocked(windows, tokyoTime(7, '09:00'))).toBe(true);
    expect(scheduleBlockEnd(windows, tokyoTime(7, '07:00'), tokyo, Infinity)).toBe(
      tokyoTime(7, '11:00'),
    );
    expect(upcomingBlocks(windows, tokyoTime(7, '06:00'), tokyo)).toEqual([
      { start: tokyoTime(7, '07:00'), end: tokyoTime(7, '11:00') },
    ]);
  });

  it('chains an overnight period into a morning period on the next day', () => {
    const windows = [window(SUN, '22:00', '06:00'), window(MON, '05:00', '08:00')];
    expect(scheduleBlockEnd(windows, tokyoTime(13, '23:00'), tokyo, Infinity)).toBe(
      tokyoTime(14, '08:00'),
    );
  });

  it('returns null for the block end when not blocked, or when it passes the horizon', () => {
    const windows = [window(MON, '07:00', '09:00')];
    expect(scheduleBlockEnd(windows, tokyoTime(7, '10:00'), tokyo, Infinity)).toBeNull();
    expect(
      scheduleBlockEnd(windows, tokyoTime(7, '08:00'), tokyo, tokyoTime(7, '08:30')),
    ).toBeNull();
  });
});

describe('upcoming blocks', () => {
  it('lists the active block first and later ones within a week', () => {
    const windows = [window(MON | FRI, '07:00', '09:00')];
    expect(upcomingBlocks(windows, tokyoTime(7, '08:00'), tokyo)).toEqual([
      { start: tokyoTime(7, '07:00'), end: tokyoTime(7, '09:00') },
      { start: tokyoTime(11, '07:00'), end: tokyoTime(11, '09:00') },
    ]);
    // Seven local days: today and the next six. Next Monday is day 8.
    expect(upcomingBlocks(windows, tokyoTime(7, '08:00'), tokyo, 8)).toHaveLength(3);
    expect(nextScheduleStart(windows, tokyoTime(7, '08:00'), tokyo)).toBe(tokyoTime(11, '07:00'));
  });

  it('includes an overnight block that began yesterday', () => {
    const windows = [window(SUN, '22:00', '06:00')];
    expect(upcomingBlocks(windows, tokyoTime(14, '01:00'), tokyo)[0]).toEqual({
      start: tokyoTime(13, '22:00'),
      end: tokyoTime(14, '06:00'),
    });
  });

  it('is empty without enabled periods', () => {
    expect(upcomingBlocks([], tokyoTime(7, '08:00'), tokyo)).toEqual([]);
    expect(nextScheduleStart([], tokyoTime(7, '08:00'), tokyo)).toBeNull();
  });

  it('merges nested and touching intervals', () => {
    expect(
      mergeIntervals([
        { start: 5, end: 6 },
        { start: 1, end: 4 },
        { start: 2, end: 3 },
        { start: 4, end: 5 },
        { start: 8, end: 9 },
      ]),
    ).toEqual([
      { start: 1, end: 6 },
      { start: 8, end: 9 },
    ]);
  });
});

describe('daylight-saving transitions (New York)', () => {
  const sunday = (time: string, offset: string, day = '08', month = '03') =>
    at(`2026-${month}-${day}T${time}:00${offset}`);

  it('blocks by wall time on the short day', () => {
    const windows = [window(SUN, '01:00', '04:00')];
    // 01:00 EST to 04:00 EDT is two real hours.
    const occurrence = occurrenceOn(
      windows[0] as BlockedWindow,
      { year: 2026, month: 3, day: 8 },
      newYork,
    );
    expect(occurrence).toEqual({
      start: sunday('01:00', '-05:00'),
      end: sunday('04:00', '-04:00'),
    });
    expect(occurrence && occurrence.end - occurrence.start).toBe(2 * 3_600_000);
    expect(isScheduleBlocked(windows, sunday('03:59', '-04:00'), newYork)).toBe(true);
  });

  it('starts a period beginning in the skipped hour at the transition', () => {
    const windows = [window(SUN, '02:30', '05:00')];
    expect(isScheduleBlocked(windows, sunday('01:59', '-05:00'), newYork)).toBe(false);
    expect(isScheduleBlocked(windows, sunday('03:00', '-04:00'), newYork)).toBe(true);
  });

  it('skips a period that lies entirely inside the skipped hour', () => {
    const inGap = window(SUN, '02:10', '02:40');
    expect(occurrenceOn(inGap, { year: 2026, month: 3, day: 8 }, newYork)).toBeNull();
    expect(occurrenceOn(inGap, { year: 2026, month: 3, day: 15 }, newYork)).not.toBeNull();
  });

  it('ends at the first occurrence of a repeated wall time on the long day', () => {
    const windows = [window(SUN, '00:00', '01:30')];
    const first130 = sunday('01:30', '-04:00', '01', '11');
    const second100 = sunday('01:00', '-05:00', '01', '11');
    expect(isScheduleBlocked(windows, first130 - 1, newYork)).toBe(true);
    expect(isScheduleBlocked(windows, first130, newYork)).toBe(false);
    expect(isScheduleBlocked(windows, second100, newYork)).toBe(false);
  });

  it('keeps an overnight period across the long night', () => {
    const windows = [window(SAT, '22:00', '06:00')];
    const occurrence = occurrenceOn(
      windows[0] as BlockedWindow,
      { year: 2026, month: 10, day: 31 },
      newYork,
    );
    expect(occurrence && occurrence.end - occurrence.start).toBe(9 * 3_600_000);
  });
});

describe('time-zone change', () => {
  it('evaluates the same instant by the wall time of the current zone', () => {
    const windows = [window(MON, '07:00', '09:00')];
    const instant = at('2026-12-07T08:00:00+09:00'); // Monday 08:00 Tokyo = Sunday 18:00 New York
    expect(isScheduleBlocked(windows, instant, tokyo)).toBe(true);
    expect(isScheduleBlocked(windows, instant, newYork)).toBe(false);
  });
});

describe('overlap information for the editor', () => {
  it('finds overlapping enabled periods by wall time', () => {
    const morning = window(MON, '07:00', '09:00');
    const late = window(MON, '08:30', '10:00');
    const adjacent = window(MON, '09:00', '10:00');
    const otherDay = window(FRI, '07:00', '09:00');
    const disabled = window(MON, '07:00', '09:00', false);
    expect(overlappingWindowIds(morning, [late, adjacent, otherDay, disabled])).toEqual([late.id]);
  });

  it('detects overlap through overnight wrap, including Sunday into Monday', () => {
    const sundayNight = window(SUN, '23:00', '02:00');
    const mondayEarly = window(MON, '01:00', '03:00');
    expect(overlappingWindowIds(sundayNight, [mondayEarly])).toEqual([mondayEarly.id]);
    expect(overlappingWindowIds(mondayEarly, [sundayNight])).toEqual([sundayNight.id]);
  });

  it('returns nothing for an invalid candidate', () => {
    expect(
      overlappingWindowIds(window(0, '07:00', '09:00'), [window(MON, '07:00', '09:00')]),
    ).toEqual([]);
  });
});
