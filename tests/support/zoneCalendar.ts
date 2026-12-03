import { createCalendar, type TimeZoneCalendar } from '@/features/wellbeing/domain/calendar';
import { zoneOffsetFor } from '@/platform/timeZone';

/**
 * Calendar for a named IANA time zone, using Node's ICU data through the app's own offset function
 * (`zoneOffsetFor`). Lets tests exercise DST rules and time-zone changes independently of the
 * machine's own zone.
 */
export function zoneCalendar(timeZone: string): TimeZoneCalendar {
  const offset = zoneOffsetFor(timeZone);
  if (offset === null) {
    throw new Error(`Unsupported test time zone: ${timeZone}`);
  }
  return createCalendar(offset);
}

/** Instant for a wall time given as an ISO string with an explicit offset. */
export function at(iso: string): number {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) {
    throw new Error(`Bad test time: ${iso}`);
  }
  return instant;
}
