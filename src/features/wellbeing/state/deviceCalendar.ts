import { readDeviceTimeZone, runtimeStartZoneOffset, zoneOffsetFor } from '@/platform/timeZone';

import { createCalendar, type TimeZoneCalendar } from '../domain/calendar';

/**
 * Calendar of the device's time zone at the moment of the call. Callers take a new calendar for
 * each evaluation, so a time-zone change applies at the next one (the 5 s watchdog notices the new
 * UTC offset). Falls back to the zone the JavaScript runtime started with if the platform reports
 * no usable zone.
 */
export function createDeviceCalendar(
  readZone: () => string | null = readDeviceTimeZone,
): TimeZoneCalendar {
  const zone = readZone();
  const offset = zone === null ? null : zoneOffsetFor(zone);
  return createCalendar(offset ?? runtimeStartZoneOffset);
}
