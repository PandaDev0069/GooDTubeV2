import type { TimeZoneCalendar } from './calendar';
import { addDays, MINUTES_PER_DAY, weekdayOf, type LocalDate, type Weekday } from './localDate';

/** A recurring blocked period as stored. */
export interface BlockedWindow {
  readonly id: number;
  readonly enabled: boolean;
  /** Bit 0 = Monday … bit 6 = Sunday: the days on which the period begins. */
  readonly weekdayMask: number;
  /** Minutes after local midnight, 0–1439. */
  readonly startMinute: number;
  /** Minutes after local midnight, 0–1439. An end at or before the start ends the next day. */
  readonly endMinute: number;
}

export type BlockedWindowInput = Omit<BlockedWindow, 'id'>;

/** A blocked span of real time, `[start, end)` in epoch milliseconds. */
export interface Interval {
  readonly start: number;
  readonly end: number;
}

export const ALL_WEEKDAYS_MASK = 0b111_1111;

export type WindowInputError =
  'no-weekdays' | 'invalid-weekdays' | 'invalid-start' | 'invalid-end' | 'same-start-end';

export function hasWeekday(mask: number, weekday: Weekday): boolean {
  return (mask & (1 << weekday)) !== 0;
}

export function toggleWeekday(mask: number, weekday: Weekday): number {
  return mask ^ (1 << weekday);
}

export function weekdaysInMask(mask: number): Weekday[] {
  return ([0, 1, 2, 3, 4, 5, 6] as const).filter((weekday) => hasWeekday(mask, weekday));
}

function isMinute(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < MINUTES_PER_DAY;
}

/** All problems with an input; empty when it may be stored. */
export function validateWindowInput(input: BlockedWindowInput): WindowInputError[] {
  const errors: WindowInputError[] = [];
  if (!Number.isInteger(input.weekdayMask) || input.weekdayMask < 0 || input.weekdayMask > 127) {
    errors.push('invalid-weekdays');
  } else if (input.weekdayMask === 0) {
    errors.push('no-weekdays');
  }
  if (!isMinute(input.startMinute)) {
    errors.push('invalid-start');
  }
  if (!isMinute(input.endMinute)) {
    errors.push('invalid-end');
  }
  if (isMinute(input.startMinute) && input.startMinute === input.endMinute) {
    errors.push('same-start-end');
  }
  return errors;
}

/** The period ends on the day after it begins. */
export function isOvernight(window: Pick<BlockedWindow, 'startMinute' | 'endMinute'>): boolean {
  return window.endMinute < window.startMinute;
}

/**
 * The real-time interval of `window` when it begins on `date`, or `null` if it does not begin
 * that day (disabled, weekday not selected) or has no length because the wall times fall inside
 * a skipped DST hour. Recurrence is decided by the start day only.
 */
export function occurrenceOn(
  window: BlockedWindow,
  date: LocalDate,
  calendar: TimeZoneCalendar,
): Interval | null {
  if (!window.enabled || !hasWeekday(window.weekdayMask, weekdayOf(date))) {
    return null;
  }
  const start = calendar.toInstant(date, window.startMinute);
  const endDate = isOvernight(window) ? addDays(date, 1) : date;
  const end = calendar.toInstant(endDate, window.endMinute);
  return end > start ? { start, end } : null;
}

/** Occurrences that begin on any local date from `firstDate` for `dayCount` days. */
export function occurrencesBetween(
  windows: readonly BlockedWindow[],
  firstDate: LocalDate,
  dayCount: number,
  calendar: TimeZoneCalendar,
): Interval[] {
  const intervals: Interval[] = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = addDays(firstDate, offset);
    for (const window of windows) {
      const occurrence = occurrenceOn(window, date, calendar);
      if (occurrence !== null) {
        intervals.push(occurrence);
      }
    }
  }
  return intervals;
}

/** Occurrences containing `instant` (the union semantics: any one blocks). */
export function activeOccurrences(
  windows: readonly BlockedWindow[],
  instant: number,
  calendar: TimeZoneCalendar,
): Interval[] {
  // Every period is shorter than a day, so only periods beginning today or yesterday can cover
  // the instant.
  const today = calendar.toLocal(instant).date;
  return occurrencesBetween(windows, addDays(today, -1), 2, calendar).filter(
    (interval) => interval.start <= instant && instant < interval.end,
  );
}

export function isScheduleBlocked(
  windows: readonly BlockedWindow[],
  instant: number,
  calendar: TimeZoneCalendar,
): boolean {
  return activeOccurrences(windows, instant, calendar).length > 0;
}

/** Sorts and joins overlapping or touching intervals (adjacent periods are one block). */
export function mergeIntervals(intervals: readonly Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Interval[] = [];
  for (const interval of sorted) {
    const last = merged[merged.length - 1];
    if (last !== undefined && interval.start <= last.end) {
      merged[merged.length - 1] = { start: last.start, end: Math.max(last.end, interval.end) };
    } else {
      merged.push(interval);
    }
  }
  return merged;
}

/**
 * Blocked spans that end after `now`, merged, beginning within `days` local days. The first one
 * may already be active (its start is before `now`).
 */
export function upcomingBlocks(
  windows: readonly BlockedWindow[],
  now: number,
  calendar: TimeZoneCalendar,
  days = 7,
): Interval[] {
  const today = calendar.toLocal(now).date;
  const occurrences = occurrencesBetween(windows, addDays(today, -1), days + 1, calendar);
  return mergeIntervals(occurrences).filter((interval) => interval.end > now);
}

/**
 * End of the merged blocked span containing `instant`, or `null` when the schedule does not block
 * at `instant`. Returns `null` too if blocking continues past `horizon` (no finite end known).
 */
export function scheduleBlockEnd(
  windows: readonly BlockedWindow[],
  instant: number,
  calendar: TimeZoneCalendar,
  horizon: number,
): number | null {
  let end = instant;
  for (;;) {
    const active = activeOccurrences(windows, end, calendar);
    if (active.length === 0) {
      return end === instant ? null : end;
    }
    end = Math.max(...active.map((interval) => interval.end));
    if (end > horizon) {
      return null;
    }
  }
}

/** Next instant after `now` at which a blocked period begins (not counting one active now). */
export function nextScheduleStart(
  windows: readonly BlockedWindow[],
  now: number,
  calendar: TimeZoneCalendar,
  days = 8,
): number | null {
  const next = upcomingBlocks(windows, now, calendar, days).find((block) => block.start > now);
  return next?.start ?? null;
}

const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

/** Wall-clock spans of a window in a week, minutes from Monday 00:00, split at the week's end. */
function weeklySpans(window: BlockedWindowInput): [number, number][] {
  const spans: [number, number][] = [];
  for (const weekday of weekdaysInMask(window.weekdayMask)) {
    const start = weekday * MINUTES_PER_DAY + window.startMinute;
    const length = isOvernight(window)
      ? MINUTES_PER_DAY - window.startMinute + window.endMinute
      : window.endMinute - window.startMinute;
    const end = start + length;
    if (end <= MINUTES_PER_WEEK) {
      spans.push([start, end]);
    } else {
      spans.push([start, MINUTES_PER_WEEK], [0, end - MINUTES_PER_WEEK]);
    }
  }
  return spans;
}

/**
 * IDs of `others` whose wall-clock periods overlap `candidate` (information for the editor;
 * overlaps are allowed and form a union). Touching periods do not overlap. Disabled periods are
 * ignored. DST is not considered here.
 */
export function overlappingWindowIds(
  candidate: BlockedWindowInput,
  others: readonly BlockedWindow[],
): number[] {
  if (validateWindowInput(candidate).length > 0) {
    return [];
  }
  const mine = weeklySpans(candidate);
  return others
    .filter((other) => other.enabled && validateWindowInput(other).length === 0)
    .filter((other) =>
      weeklySpans(other).some(([start, end]) => mine.some(([s, e]) => start < e && s < end)),
    )
    .map((other) => other.id);
}
