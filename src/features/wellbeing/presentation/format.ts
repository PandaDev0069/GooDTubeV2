import type { AccessDecision, BlockReason } from '../domain/access';
import type { TimeZoneCalendar } from '../domain/calendar';
import { daysBetween, MS_PER_MINUTE, weekdayOf, type LocalDate } from '../domain/localDate';
import {
  ALL_WEEKDAYS_MASK,
  isOvernight,
  weekdaysInMask,
  type BlockedWindowInput,
  type Interval,
} from '../domain/schedule';

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAY_LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const WEEKDAYS_MASK = 0b001_1111;
const WEEKEND_MASK = 0b110_0000;

/** "0 min", "45 min", "1 h", "1 h 5 min". Rounds down to whole minutes. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(Math.max(0, ms) / MS_PER_MINUTE);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} min`;
  }
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/**
 * Allowance left today. Whole minutes are rounded down, so a positive amount under a minute reads
 * "less than 1 min": "0 min" would suggest that Watch is already closed.
 */
export function formatRemaining(ms: number): string {
  return ms > 0 && ms < MS_PER_MINUTE ? 'less than 1 min' : formatDuration(ms);
}

/**
 * Time left until an instant, rounded up to whole seconds: "45 s", "12 min 5 s", "1 h 23 min"
 * (seconds are dropped from one hour on).
 */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  if (totalSeconds >= 3600) {
    const totalMinutes = Math.ceil(totalSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
  }
  return `${seconds} s`;
}

/** Compact form for chart labels: "0m", "45m", "2h", "1h5m". */
export function formatShortDuration(ms: number): string {
  const totalMinutes = Math.floor(Math.max(0, ms) / MS_PER_MINUTE);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes}m`;
  }
  return minutes === 0 ? `${hours}h` : `${hours}h${minutes}m`;
}

/** 24-hour "HH:MM". */
export function formatMinuteOfDay(minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function describeWeekdays(mask: number): string {
  if (mask === ALL_WEEKDAYS_MASK) {
    return 'Every day';
  }
  if (mask === WEEKDAYS_MASK) {
    return 'Weekdays';
  }
  if (mask === WEEKEND_MASK) {
    return 'Weekends';
  }
  return weekdaysInMask(mask)
    .map((weekday) => WEEKDAY_SHORT[weekday])
    .join(', ');
}

/** "Weekdays · 07:00–09:00" or "Fri · 23:00–02:00 (next day)". */
export function describeWindow(window: BlockedWindowInput): string {
  const times = `${formatMinuteOfDay(window.startMinute)}–${formatMinuteOfDay(window.endMinute)}`;
  const nextDay = isOvernight(window) ? ' (next day)' : '';
  return `${describeWeekdays(window.weekdayMask)} · ${times}${nextDay}`;
}

function dayName(date: LocalDate, today: LocalDate): string {
  const offset = daysBetween(today, date);
  if (offset === 0) {
    return 'Today';
  }
  if (offset === 1) {
    return 'Tomorrow';
  }
  return WEEKDAY_SHORT[weekdayOf(date)];
}

/** "Today 17:00–20:00", "Fri 23:00 – Sat 02:00". */
export function describeInterval(
  interval: Interval,
  now: number,
  calendar: TimeZoneCalendar,
): string {
  const today = calendar.toLocal(now).date;
  const start = calendar.toLocal(interval.start);
  const end = calendar.toLocal(interval.end);
  const startText = `${dayName(start.date, today)} ${formatMinuteOfDay(start.minuteOfDay)}`;
  const sameDay = daysBetween(start.date, end.date) === 0;
  const endsAtMidnight = daysBetween(start.date, end.date) === 1 && end.minuteOfDay === 0;
  if (sameDay || endsAtMidnight) {
    return `${startText}–${endsAtMidnight ? '24:00' : formatMinuteOfDay(end.minuteOfDay)}`;
  }
  return `${startText} – ${dayName(end.date, today)} ${formatMinuteOfDay(end.minuteOfDay)}`;
}

/** "today at 09:00", "tomorrow at 00:00", "on Fri at 07:00". */
export function describeInstant(instant: number, now: number, calendar: TimeZoneCalendar): string {
  const today = calendar.toLocal(now).date;
  const local = calendar.toLocal(instant);
  const time = formatMinuteOfDay(local.minuteOfDay);
  const offset = daysBetween(today, local.date);
  if (offset === 0) {
    return `today at ${time}`;
  }
  if (offset === 1) {
    return `tomorrow at ${time}`;
  }
  return `on ${WEEKDAY_SHORT[weekdayOf(local.date)]} at ${time}`;
}

const REASON_TEXT: Readonly<Record<BlockReason, string>> = {
  schedule: 'A blocked period is active',
  limit: 'The daily limit is reached',
  storage: 'Local data could not be read or saved',
};

/** One sentence per reason, schedule first, without a final period. */
export function describeReason(reason: BlockReason): string {
  return REASON_TEXT[reason];
}

/** Title and detail for the current policy status. */
export function describeDecision(
  decision: AccessDecision,
  now: number,
  calendar: TimeZoneCalendar,
): { readonly title: string; readonly detail: string } {
  if (decision.allowed) {
    const next =
      decision.nextScheduleStart === null
        ? 'No blocked period in the next 7 days.'
        : `Next blocked period starts ${describeInstant(decision.nextScheduleStart, now, calendar)}.`;
    return { title: 'Watch is available', detail: next };
  }
  const reasons = decision.reasons.map((reason) => REASON_TEXT[reason]).join('. ');
  const until =
    decision.nextAllowedAt === null
      ? 'No end time is known.'
      : `Allowed again ${describeInstant(decision.nextAllowedAt, now, calendar)}.`;
  return { title: 'Watch is blocked', detail: `${reasons}. ${until}` };
}

/** Day label for the history chart, e.g. "Mon"; the last entry is "Today". */
export function historyLabel(date: LocalDate, today: LocalDate): string {
  return daysBetween(date, today) === 0 ? 'Today' : WEEKDAY_SHORT[weekdayOf(date)];
}
