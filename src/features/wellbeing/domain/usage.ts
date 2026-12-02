import type { TimeZoneCalendar } from './calendar';
import { addDays, formatLocalDate, type LocalDate } from './localDate';

/** Usage time assigned to one local date. */
export interface UsageAllocation {
  /** `YYYY-MM-DD` */
  readonly localDate: string;
  readonly ms: number;
}

export interface DailyUsage {
  /** `YYYY-MM-DD` */
  readonly localDate: string;
  readonly usedMs: number;
}

/**
 * Splits the elapsed span `[start, end)` at local midnights so each day gets only its own part
 * (23:59:58 → 00:00:03 gives 2 s and 3 s). Elapsed time is real time, so a DST day contributes
 * 23 or 25 hours at most.
 */
export function allocateUsage(
  start: number,
  end: number,
  calendar: TimeZoneCalendar,
): UsageAllocation[] {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new RangeError('Usage span must be finite and not reversed.');
  }
  const allocations: UsageAllocation[] = [];
  let cursor = start;
  while (cursor < end) {
    const date = calendar.toLocal(cursor).date;
    const nextMidnight = calendar.toInstant(addDays(date, 1), 0);
    const segmentEnd = Math.min(end, nextMidnight);
    allocations.push({ localDate: formatLocalDate(date), ms: segmentEnd - cursor });
    cursor = segmentEnd;
  }
  return allocations;
}

/**
 * When usage counts toward the daily limit (ADR-006, W03): the app is in the foreground, the
 * Watch screen is focused, browsing is permitted and the WebView is mounted. Time in the Usage
 * and Settings screens, on a blocked screen or in the background does not count. M5 feeds this
 * from lifecycle events.
 */
export interface UsageContext {
  readonly appActive: boolean;
  readonly watchFocused: boolean;
  readonly accessAllowed: boolean;
  readonly browserMounted: boolean;
}

export function isCountingUsage(context: UsageContext): boolean {
  return (
    context.appActive && context.watchFocused && context.accessAllowed && context.browserMounted
  );
}

/**
 * `days` consecutive dates ending with `lastDate`, oldest first, with zero for dates without a
 * record (the seven-day history shows empty days explicitly).
 */
export function usageSeries(
  records: readonly DailyUsage[],
  lastDate: LocalDate,
  days: number,
): DailyUsage[] {
  const byDate = new Map(records.map((record) => [record.localDate, record.usedMs]));
  return Array.from({ length: days }, (_, index) => {
    const localDate = formatLocalDate(addDays(lastDate, index - days + 1));
    return { localDate, usedMs: byDate.get(localDate) ?? 0 };
  });
}
