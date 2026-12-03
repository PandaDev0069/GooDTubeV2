/**
 * The device's time zone, read through `Intl` (M6.2).
 *
 * Hermes fixes the local time zone of `Date` when the JavaScript runtime starts: after the user
 * changes the device time zone, `getTimezoneOffset()` keeps returning the old zone until the app
 * restarts (measured on Android 17: London → Tokyo still gave offset 0). `Intl` asks the platform
 * each time, so the current zone and its offsets come from there. `Date` remains the fallback when
 * the platform reports no usable zone.
 */

/** Offset of local time from UTC in whole minutes at an instant (UTC+9 → 540). */
export type ZoneOffset = (instant: number) => number;

/** The device's current IANA time zone, or `null` if the platform does not report a usable one. */
export function readDeviceTimeZone(): string | null {
  try {
    const zone: unknown = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof zone === 'string' && zone.length > 0 ? zone : null;
  } catch {
    return null;
  }
}

/** Offset of the zone the JavaScript runtime started with (`Date`). */
export const runtimeStartZoneOffset: ZoneOffset = (instant) =>
  -new Date(instant).getTimezoneOffset();

const QUARTER_HOUR_MS = 15 * 60_000;
const MAX_CACHED_BOUNDARIES = 4096;

/**
 * Wraps an exact offset lookup with a cache of offsets at quarter-hour boundaries. If the offset is
 * the same at both boundaries around an instant, it holds for the whole quarter hour (offsets never
 * change and change back within 15 minutes). Otherwise a transition lies in between, and the
 * instant is looked up exactly, so transitions at any moment stay exact.
 */
export function cacheAtQuarterHours(exact: ZoneOffset): ZoneOffset {
  const boundaries = new Map<number, number>();
  const atBoundary = (boundary: number): number => {
    let offset = boundaries.get(boundary);
    if (offset === undefined) {
      if (boundaries.size >= MAX_CACHED_BOUNDARIES) {
        boundaries.clear();
      }
      offset = exact(boundary);
      boundaries.set(boundary, offset);
    }
    return offset;
  };
  return (instant) => {
    const start = Math.floor(instant / QUARTER_HOUR_MS) * QUARTER_HOUR_MS;
    const before = atBoundary(start);
    return before === atBoundary(start + QUARTER_HOUR_MS) ? before : exact(instant);
  };
}

const PART_TYPES = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;
type PartType = (typeof PART_TYPES)[number];

function isPartType(type: string): type is PartType {
  return (PART_TYPES as readonly string[]).includes(type);
}

/** Exact offset of `zone` from `Intl`, or `null` if the zone is not supported. */
function intlZoneOffset(zone: string): ZoneOffset | null {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
  } catch {
    return null;
  }
  const lookup = (instant: number): number | null => {
    const wholeSecond = Math.floor(instant / 1000) * 1000;
    const parts: Partial<Record<PartType, number>> = {};
    for (const part of format.formatToParts(new Date(wholeSecond))) {
      if (isPartType(part.type)) {
        parts[part.type] = Number(part.value);
      }
    }
    const { year, month, day, hour, minute, second } = parts;
    if (
      year === undefined ||
      month === undefined ||
      day === undefined ||
      hour === undefined ||
      minute === undefined ||
      second === undefined
    ) {
      return null;
    }
    // Some engines write midnight as hour 24 even with `h23`.
    const wall = Date.UTC(year, month - 1, day, hour % 24, minute, second);
    const minutes = Math.round((wall - wholeSecond) / 60_000);
    return Number.isFinite(minutes) ? minutes : null;
  };
  try {
    if (lookup(Date.now()) === null) {
      return null;
    }
  } catch {
    return null;
  }
  return (instant) => {
    try {
      return lookup(instant) ?? runtimeStartZoneOffset(instant);
    } catch {
      return runtimeStartZoneOffset(instant);
    }
  };
}

const zoneOffsets = new Map<string, ZoneOffset | null>();

/**
 * Offset function for an IANA zone (cached per zone for the life of the runtime), or `null` if the
 * zone is not supported.
 */
export function zoneOffsetFor(zone: string): ZoneOffset | null {
  let offset = zoneOffsets.get(zone);
  if (offset === undefined) {
    const exact = intlZoneOffset(zone);
    offset = exact === null ? null : cacheAtQuarterHours(exact);
    zoneOffsets.set(zone, offset);
  }
  return offset;
}
