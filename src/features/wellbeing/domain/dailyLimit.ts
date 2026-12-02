import { MS_PER_MINUTE } from './localDate';

export interface DailyLimitSettings {
  readonly enabled: boolean;
  /** 1–1440. Kept while the limit is disabled so turning it back on restores the value. */
  readonly minutes: number;
}

export const MIN_LIMIT_MINUTES = 1;
export const MAX_LIMIT_MINUTES = 1440;
export const DEFAULT_DAILY_LIMIT: DailyLimitSettings = { enabled: false, minutes: 60 };

export function isValidLimitMinutes(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= MIN_LIMIT_MINUTES && minutes <= MAX_LIMIT_MINUTES;
}

/** Parses user text (digits only, 1–1440); `null` for anything else. */
export function parseLimitMinutes(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d{1,4}$/.test(trimmed)) {
    return null;
  }
  const minutes = Number(trimmed);
  return isValidLimitMinutes(minutes) ? minutes : null;
}

export function limitMs(limit: DailyLimitSettings): number {
  return limit.minutes * MS_PER_MINUTE;
}

/** Remaining time today, or `null` when no limit applies. Never negative. */
export function remainingMs(limit: DailyLimitSettings, usedMs: number): number | null {
  if (!limit.enabled) {
    return null;
  }
  return Math.max(0, limitMs(limit) - Math.max(0, usedMs));
}

/** The limit is reached exactly when usage equals it. */
export function isLimitReached(limit: DailyLimitSettings, usedMs: number): boolean {
  return limit.enabled && usedMs >= limitMs(limit);
}

/** Share of the limit used, 0–1, for progress displays; `null` without a limit. */
export function usedFraction(limit: DailyLimitSettings, usedMs: number): number | null {
  if (!limit.enabled) {
    return null;
  }
  return Math.min(1, Math.max(0, usedMs) / limitMs(limit));
}
