import { createCalendar, type TimeZoneCalendar } from '@/features/wellbeing/domain/calendar';

/**
 * Calendar for a named IANA time zone, using Node's ICU data. Lets tests exercise DST rules and
 * time-zone changes independently of the machine's own zone.
 */
export function zoneCalendar(timeZone: string): TimeZoneCalendar {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });
  return createCalendar((instant) => {
    const parts = Object.fromEntries(
      format.formatToParts(new Date(instant)).map((part) => [part.type, Number(part.value)]),
    );
    const wall = Date.UTC(
      parts.year ?? 0,
      (parts.month ?? 1) - 1,
      parts.day ?? 1,
      parts.hour ?? 0,
      parts.minute ?? 0,
      parts.second ?? 0,
    );
    const wholeSecond = Math.floor(instant / 1000) * 1000;
    return Math.round((wall - wholeSecond) / 60_000);
  });
}

/** Instant for a wall time given as an ISO string with an explicit offset. */
export function at(iso: string): number {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) {
    throw new Error(`Bad test time: ${iso}`);
  }
  return instant;
}
