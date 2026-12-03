import { setImmediate as realSetImmediate } from 'node:timers';

import type { AppLifecycle, LifecycleSource } from '@/platform/appLifecycle';
import type { Clock, MonotonicClock, Scheduler, TimerHandle } from '@/platform/clock';

/**
 * Controllable time for tracker and policy tests:
 * - `advance(ms)`: time passes normally; due timers fire in order, each at its own time.
 * - `suspend(ms)`: time passes but no timer fires (a backgrounded or suspended JavaScript thread);
 *   overdue timers fire late on the next `advance`.
 * - `shiftWall(ms)` / `setWall(t)`: a manual wall-clock change; elapsed (monotonic) time is unchanged.
 */
export interface FakeTime {
  readonly clock: Clock;
  readonly monotonic: MonotonicClock;
  readonly scheduler: Scheduler;
  wall(): number;
  mono(): number;
  advance(ms: number): Promise<void>;
  suspend(ms: number): void;
  shiftWall(ms: number): void;
  setWall(instant: number): void;
  pendingTimers(): number;
  /** Drops every timer without running it (the process was killed). */
  dropTimers(): void;
}

interface FakeTimer {
  readonly id: number;
  readonly due: number;
  readonly callback: () => void;
}

/**
 * Lets queued promise chains (including real `node:sqlite` work) run to completion. Uses Node's own
 * `setImmediate`, which Jest's fake timers (enabled by `renderRouter`) do not replace.
 */
export async function settle(rounds = 25): Promise<void> {
  for (let index = 0; index < rounds; index += 1) {
    await new Promise<void>((resolve) => realSetImmediate(resolve));
  }
}

export function createFakeTime(startWall: number, startMono = 1_000): FakeTime {
  let wall = startWall;
  let mono = startMono;
  let nextId = 1;
  let timers: FakeTimer[] = [];

  const move = (ms: number) => {
    wall += ms;
    mono += ms;
  };

  return {
    clock: { now: () => wall },
    monotonic: { now: () => mono },
    scheduler: {
      setTimeout: (callback, delayMs) => {
        const timer = { id: nextId, due: mono + Math.max(0, delayMs), callback };
        nextId += 1;
        timers.push(timer);
        return timer.id as unknown as TimerHandle;
      },
      clearTimeout: (handle) => {
        timers = timers.filter((timer) => timer.id !== (handle as unknown as number));
      },
    },
    wall: () => wall,
    mono: () => mono,
    advance: async (ms) => {
      const target = mono + ms;
      for (;;) {
        const due = timers
          .filter((timer) => timer.due <= target)
          .sort((a, b) => a.due - b.due || a.id - b.id)[0];
        if (due === undefined) {
          break;
        }
        timers = timers.filter((timer) => timer.id !== due.id);
        move(Math.max(0, due.due - mono));
        due.callback();
        await settle();
      }
      move(target - mono);
      await settle();
    },
    suspend: (ms) => move(ms),
    shiftWall: (ms) => {
      wall += ms;
    },
    setWall: (instant) => {
      wall = instant;
    },
    pendingTimers: () => timers.length,
    dropTimers: () => {
      timers = [];
    },
  };
}

export interface FakeLifecycle extends LifecycleSource {
  set(lifecycle: AppLifecycle): void;
}

export function createFakeLifecycle(initial: AppLifecycle = 'active'): FakeLifecycle {
  let current = initial;
  let listeners: ((lifecycle: AppLifecycle) => void)[] = [];
  return {
    current: () => current,
    subscribe: (listener) => {
      listeners.push(listener);
      return () => {
        listeners = listeners.filter((other) => other !== listener);
      };
    },
    set: (lifecycle) => {
      current = lifecycle;
      for (const listener of [...listeners]) {
        listener(lifecycle);
      }
    },
  };
}
