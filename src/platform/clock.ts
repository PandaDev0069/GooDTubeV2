/** Wall clock, injected so time-dependent code is testable. Used for calendar days and schedules. */
export interface Clock {
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

/**
 * Monotonic clock in milliseconds (may be fractional), for elapsed durations only. It never jumps
 * when the user or the network changes the wall clock. Its origin is arbitrary.
 */
export interface MonotonicClock {
  now(): number;
}

/** `performance.now()`: React Native backs it with a steady (monotonic) platform clock. */
export const systemMonotonicClock: MonotonicClock = { now: () => performance.now() };

export type TimerHandle = ReturnType<typeof setTimeout>;

/**
 * One-shot timers, injected so tests can delay or suspend them. Callers must never assume that a
 * timer fired on time: they re-read the clocks when it fires.
 */
export interface Scheduler {
  setTimeout(callback: () => void, delayMs: number): TimerHandle;
  clearTimeout(handle: TimerHandle): void;
}

export const systemScheduler: Scheduler = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle),
};
