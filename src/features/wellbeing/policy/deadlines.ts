import type { AccessDecision } from '../domain/access';
import { startOfNextLocalDay, type TimeZoneCalendar } from '../domain/calendar';

export interface DeadlineInput {
  readonly now: number;
  readonly decision: AccessDecision;
  /** Whether usage is being counted now (only then does the daily limit approach). */
  readonly counting: boolean;
  readonly calendar: TimeZoneCalendar;
}

/**
 * The next instant at which the access decision can change without any other event:
 * - the daily limit runs out (only while usage is counted),
 * - a blocked period starts,
 * - access becomes possible again (end of blocked periods and/or the next day),
 * - local midnight (usage resets).
 * Wall-clock changes and settings edits are separate events that re-evaluate at once.
 */
export function nextDeadline({ now, decision, counting, calendar }: DeadlineInput): number {
  const candidates = [startOfNextLocalDay(calendar, now)];
  if (decision.allowed) {
    if (counting && decision.remainingMs !== null) {
      candidates.push(now + decision.remainingMs);
    }
    if (decision.nextScheduleStart !== null) {
      candidates.push(decision.nextScheduleStart);
    }
  } else if (decision.nextAllowedAt !== null) {
    candidates.push(decision.nextAllowedAt);
  }
  return Math.max(now, Math.min(...candidates));
}

/** Offset of local time from UTC in whole minutes at `instant`, as the calendar sees it. */
export function utcOffsetMinutes(calendar: TimeZoneCalendar, instant: number): number {
  const local = calendar.toLocal(instant);
  const localMinutes =
    Date.UTC(local.date.year, local.date.month - 1, local.date.day) / 60_000 + local.minuteOfDay;
  return localMinutes - Math.floor(instant / 60_000);
}
