import { startOfNextLocalDay, type TimeZoneCalendar } from './calendar';
import { isLimitReached, remainingMs, type DailyLimitSettings } from './dailyLimit';
import { isSameLocalDate, MS_PER_DAY } from './localDate';
import {
  isScheduleBlocked,
  nextScheduleStart,
  scheduleBlockEnd,
  type BlockedWindow,
} from './schedule';

/** Why browsing is not permitted. `storage`: settings or usage could not be read (fail closed). */
export type BlockReason = 'schedule' | 'limit' | 'storage';

export type AccessDecision =
  | {
      readonly allowed: true;
      /** Time left under the daily limit, or `null` without a limit. */
      readonly remainingMs: number | null;
      /** When the next blocked period begins, or `null` if none within the next week. */
      readonly nextScheduleStart: number | null;
    }
  | {
      readonly allowed: false;
      /** Every reason that applies now, schedule first. Never empty. */
      readonly reasons: readonly BlockReason[];
      /** Earliest instant at which no restriction applies, or `null` if none is known. */
      readonly nextAllowedAt: number | null;
    };

export interface AccessInput {
  readonly now: number;
  readonly dailyLimit: DailyLimitSettings;
  readonly windows: readonly BlockedWindow[];
  /** Usage counted for the local date of `now` (persisted plus not yet saved). */
  readonly usedTodayMs: number;
  readonly calendar: TimeZoneCalendar;
}

/** Searching further than this finds no finite end (for example, periods covering every hour). */
const SEARCH_HORIZON_MS = 8 * MS_PER_DAY;

export function evaluateAccess(input: AccessInput): AccessDecision {
  const { now, dailyLimit, windows, usedTodayMs, calendar } = input;
  const reasons: BlockReason[] = [];
  if (isScheduleBlocked(windows, now, calendar)) {
    reasons.push('schedule');
  }
  if (isLimitReached(dailyLimit, usedTodayMs)) {
    reasons.push('limit');
  }
  if (reasons.length === 0) {
    return {
      allowed: true,
      remainingMs: remainingMs(dailyLimit, usedTodayMs),
      nextScheduleStart: nextScheduleStart(windows, now, calendar),
    };
  }
  return { allowed: false, reasons, nextAllowedAt: nextAllowedTime(input) };
}

/** Decision when storage is unavailable: blocked with no known end. */
export const STORAGE_UNAVAILABLE: AccessDecision = {
  allowed: false,
  reasons: ['storage'],
  nextAllowedAt: null,
};

/**
 * Earliest instant ≥ `now` at which neither a blocked period nor the daily limit applies. Later
 * days start with no usage, because usage resets at local midnight. Returns `null` when no such
 * instant exists within the search horizon.
 */
export function nextAllowedTime(input: AccessInput): number | null {
  const { now, dailyLimit, windows, usedTodayMs, calendar } = input;
  const today = calendar.toLocal(now).date;
  const horizon = now + SEARCH_HORIZON_MS;
  let candidate = now;
  while (candidate <= horizon) {
    const isToday = isSameLocalDate(calendar.toLocal(candidate).date, today);
    if (isLimitReached(dailyLimit, isToday ? usedTodayMs : 0)) {
      candidate = startOfNextLocalDay(calendar, candidate);
      continue;
    }
    if (!isScheduleBlocked(windows, candidate, calendar)) {
      return candidate;
    }
    const end = scheduleBlockEnd(windows, candidate, calendar, horizon);
    if (end === null) {
      return null;
    }
    candidate = end;
  }
  return null;
}
