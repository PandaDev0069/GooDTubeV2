import { addDays, MS_PER_DAY, MS_PER_MINUTE, type LocalDate } from './localDate';

/** Local wall-clock reading of an instant. */
export interface LocalDateTime {
  readonly date: LocalDate;
  /** Whole minutes after local midnight, 0–1439. */
  readonly minuteOfDay: number;
}

/**
 * Converts between instants (epoch milliseconds) and local wall time in one time zone. Schedules
 * use wall time; usage uses elapsed time. A new calendar is taken whenever the time zone may have
 * changed (M5 re-evaluates on resume and at boundaries).
 */
export interface TimeZoneCalendar {
  toLocal(instant: number): LocalDateTime;
  /**
   * The instant at which local wall time reads `minuteOfDay` on `date`.
   * - Repeated wall time (clocks set back): the earlier instant.
   * - Skipped wall time (clocks set forward): the instant of the transition, the first moment
   *   after the gap.
   */
  toInstant(date: LocalDate, minuteOfDay: number): number;
}

/** Offset of local time from UTC in minutes at an instant (UTC+9 → 540). */
export type OffsetAt = (instant: number) => number;

/**
 * Builds a calendar from an offset function. Assumes at most one offset change within a day of
 * any instant, which holds for every current time zone.
 */
export function createCalendar(offsetMinutesAt: OffsetAt): TimeZoneCalendar {
  const offsetMs = (instant: number) => offsetMinutesAt(instant) * MS_PER_MINUTE;

  const toLocal = (instant: number): LocalDateTime => {
    const wall = new Date(instant + offsetMs(instant));
    return {
      date: {
        year: wall.getUTCFullYear(),
        month: wall.getUTCMonth() + 1,
        day: wall.getUTCDate(),
      },
      minuteOfDay: wall.getUTCHours() * 60 + wall.getUTCMinutes(),
    };
  };

  const toInstant = (date: LocalDate, minuteOfDay: number): number => {
    // Wall time written as if it were UTC; the real instant is wall − offset.
    const wall = Date.UTC(date.year, date.month - 1, date.day) + minuteOfDay * MS_PER_MINUTE;
    const before = offsetMs(wall - MS_PER_DAY);
    const after = offsetMs(wall + MS_PER_DAY);
    const valid = [wall - before, wall - after].filter(
      (instant) => instant + offsetMs(instant) === wall,
    );
    if (valid.length > 0) {
      return Math.min(...valid);
    }
    // Skipped wall time: find the transition between the two candidates (offset goes from
    // `before` to `after`), to the millisecond.
    let low = wall - after;
    let high = wall - before;
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (offsetMs(middle) === after) {
        high = middle;
      } else {
        low = middle;
      }
    }
    return high;
  };

  return { toLocal, toInstant };
}

/** Calendar of the device's current time zone (JavaScript `Date`). */
export function createDeviceCalendar(): TimeZoneCalendar {
  return createCalendar((instant) => -new Date(instant).getTimezoneOffset());
}

/** First instant of the local day containing `instant`. */
export function startOfLocalDay(calendar: TimeZoneCalendar, instant: number): number {
  return calendar.toInstant(calendar.toLocal(instant).date, 0);
}

/** First instant of the next local day: the moment daily usage resets. */
export function startOfNextLocalDay(calendar: TimeZoneCalendar, instant: number): number {
  return calendar.toInstant(addDays(calendar.toLocal(instant).date, 1), 0);
}
