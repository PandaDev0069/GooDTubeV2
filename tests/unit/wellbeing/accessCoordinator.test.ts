import {
  createAccessCoordinator,
  EVALUATION_TIMEOUT_MS,
  type AccessState,
} from '@/features/wellbeing/policy/accessCoordinator';
import { nextDeadline } from '@/features/wellbeing/policy/deadlines';
import {
  createWellbeingEngine,
  type WellbeingEngine,
} from '@/features/wellbeing/state/wellbeingEngine';
import type { UsageTracker } from '@/features/wellbeing/tracking/usageTracker';

import { settle } from '../../support/fakeTime';
import { createTestDeps, type TestDeps } from '../../support/wellbeingDeps';
import { zoneCalendar } from '../../support/zoneCalendar';

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

let deps: TestDeps;
let engine: WellbeingEngine;
let stops: (() => void)[] = [];
let failSql: RegExp | null = null;
/** Statements matching `pattern` wait for `gate` (storage that stops answering). */
let holdSql: { readonly pattern: RegExp; readonly gate: Promise<void> } | null = null;

/** Makes matching statements wait until the returned function is called. */
function holdStatements(pattern: RegExp): () => void {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  holdSql = { pattern, gate };
  return () => {
    holdSql = null;
    release();
  };
}

/** Mirrors the Watch route: the browser is mounted exactly while access is granted. */
interface Gate {
  focused: boolean;
  /** How many times the browser (and its WebView) was removed. */
  unmounts: number;
  mounts: number;
}

async function boot(
  options: {
    readonly now?: string;
    readonly timeZone?: string;
    readonly seed?: readonly string[];
    readonly focused?: boolean;
  } = {},
): Promise<Gate> {
  deps = createTestDeps({
    now: Date.parse(options.now ?? '2026-12-07T12:00:00+09:00'),
    timeZone: options.timeZone,
    connection: {
      failWhen: (sql) => failSql !== null && failSql.test(sql),
      before: (sql) => (holdSql !== null && holdSql.pattern.test(sql) ? holdSql.gate : undefined),
    },
  });
  if (options.seed !== undefined) {
    await deps.seed(...options.seed);
  }
  return start(options.focused ?? true);
}

/** Starts an engine on the current test dependencies (the database persists). */
async function start(focused: boolean): Promise<Gate> {
  engine = createWellbeingEngine(deps);
  const gate: Gate = { focused, unmounts: 0, mounts: 0 };
  let mounted = false;
  const sync = (state: AccessState) => {
    const allowed = state.status === 'ready' && state.decision?.allowed === true;
    if (allowed !== mounted) {
      mounted = allowed;
      if (allowed) {
        gate.mounts += 1;
      } else {
        gate.unmounts += 1;
      }
      engine.coordinator.setBrowserMounted(allowed);
    }
  };
  stops.push(engine.coordinator.state.subscribe(sync));
  engine.coordinator.setWatchFocused(focused);
  stops.push(engine.start());
  await settle();
  sync(access());
  await settle();
  return gate;
}

function access(): AccessState {
  return engine.coordinator.state.getState();
}

async function storedUsage(date = '2026-12-07'): Promise<number> {
  const row = (await deps
    .db()
    .getFirst('SELECT used_ms FROM daily_usage WHERE local_date = ?', [date])) as {
    used_ms: number;
  } | null;
  return row?.used_ms ?? 0;
}

async function openSessions(): Promise<number> {
  const row = (await deps
    .db()
    .getFirst('SELECT COUNT(*) AS n FROM usage_sessions WHERE ended_at IS NULL')) as { n: number };
  return row.n;
}

/** Usage now (the state holds it as of the last evaluation). */
async function usedNow(): Promise<number> {
  await engine.coordinator.evaluate('watchdog');
  return access().usedTodayMs;
}

/** Sends an event and lets the evaluation it triggers finish, as it would within milliseconds. */
async function event(send: () => void): Promise<void> {
  send();
  await settle();
}

function reasons(): readonly string[] {
  const decision = access().decision;
  return decision === null || decision.allowed ? [] : decision.reasons;
}

const LIMIT_1_MIN = 'UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 1';

afterEach(() => {
  for (const stop of stops) {
    stop();
  }
  stops = [];
  failSql = null;
  holdSql = null;
});

describe('access coordinator: initialization (M5.2)', () => {
  it('grants nothing before the policy has been evaluated', async () => {
    deps = createTestDeps();
    engine = createWellbeingEngine(deps);
    stops.push(engine.start());
    expect(access().status).toBe('initializing');
    expect(access().decision).toBeNull();
    await settle();
    expect(access().status).toBe('ready');
    expect(access().decision?.allowed).toBe(true);
  });

  it('fails closed when storage cannot be opened, and recovers on retry', async () => {
    deps = createTestDeps();
    deps.failOpen(true);
    engine = createWellbeingEngine(deps);
    stops.push(engine.start());
    await settle();
    expect(access().status).toBe('error');
    expect(access().decision).toEqual({
      allowed: false,
      reasons: ['storage'],
      nextAllowedAt: null,
    });
    deps.failOpen(false);
    await engine.coordinator.retry();
    await settle();
    expect(access().status).toBe('ready');
    expect(access().decision?.allowed).toBe(true);
  });

  it('fails closed when interrupted sessions cannot be closed at startup', async () => {
    failSql = /UPDATE usage_sessions SET ended_at = last_checkpoint_at/;
    await boot();
    expect(access().status).toBe('error');
    expect(access().counting).toBe(false);
    failSql = null;
    await engine.coordinator.retry();
    await settle();
    expect(access().status).toBe('ready');
  });

  it('starts already blocked without ever granting access', async () => {
    const gate = await boot({
      seed: [LIMIT_1_MIN, "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)"],
    });
    expect(reasons()).toEqual(['limit']);
    expect(gate.mounts).toBe(0);
  });
});

describe('access coordinator: accounting (M5.1, M5.6)', () => {
  it('counts only foreground Watch time with the browser present', async () => {
    const gate = await boot();
    expect(access().counting).toBe(true);
    await deps.time.advance(10 * SECOND); // Watch
    gate.focused = false;
    await event(() => engine.coordinator.setWatchFocused(false)); // Settings
    await deps.time.advance(20 * SECOND);
    await event(() => engine.coordinator.setWatchFocused(true));
    await deps.time.advance(5 * SECOND); // Watch
    await event(() => deps.fakeLifecycle.set('background'));
    await deps.time.advance(30 * SECOND);
    await event(() => deps.fakeLifecycle.set('active'));
    expect(await usedNow()).toBe(15 * SECOND);
    await event(() => engine.coordinator.setWatchFocused(false));
    expect(await storedUsage()).toBe(15 * SECOND);
  });

  it('does not count inactive time (iOS app switcher, Control Center)', async () => {
    await boot();
    await deps.time.advance(3 * SECOND);
    await event(() => deps.fakeLifecycle.set('inactive'));
    await deps.time.advance(7 * SECOND);
    await event(() => deps.fakeLifecycle.set('active'));
    await deps.time.advance(2 * SECOND);
    expect(await usedNow()).toBe(5 * SECOND);
  });

  it('saves a checkpoint every five seconds while counting', async () => {
    await boot();
    await deps.time.advance(5 * SECOND);
    expect(await storedUsage()).toBe(5 * SECOND);
    await deps.time.advance(5 * SECOND);
    expect(await storedUsage()).toBe(10 * SECOND);
  });

  it('measures elapsed time when timers fire late or are suspended', async () => {
    await boot();
    deps.time.suspend(4 * SECOND); // the timer is 4 s late
    await deps.time.advance(0);
    deps.time.suspend(9 * SECOND); // a 9 s busy JavaScript thread
    await deps.time.advance(0);
    await deps.time.advance(2_500);
    expect(await usedNow()).toBe(15_500);
  });

  it('ignores duplicate lifecycle events', async () => {
    await boot();
    await deps.time.advance(2 * SECOND);
    await event(() => {
      deps.fakeLifecycle.set('background');
      deps.fakeLifecycle.set('background');
    });
    await deps.time.advance(10 * SECOND);
    await event(() => {
      deps.fakeLifecycle.set('active');
      deps.fakeLifecycle.set('active');
    });
    await deps.time.advance(3 * SECOND);
    expect(await usedNow()).toBe(5 * SECOND);
    expect(await openSessions()).toBeLessThanOrEqual(1);
  });

  it('survives rapid tab switching without overlapping or duplicate time', async () => {
    await boot();
    let focusedMs = 0;
    for (let index = 0; index < 40; index += 1) {
      const focused = index % 2 === 1;
      await event(() => engine.coordinator.setWatchFocused(focused));
      await deps.time.advance(150);
      if (focused) {
        focusedMs += 150;
      }
      expect(await openSessions()).toBeLessThanOrEqual(1);
    }
    await event(() => engine.coordinator.setWatchFocused(false));
    expect(await storedUsage()).toBe(focusedMs);
    expect(await openSessions()).toBe(0);
  });

  it('recovers after a process kill with the loss bounded by one checkpoint interval', async () => {
    await boot();
    await deps.time.advance(13 * SECOND); // checkpoints at 5 s and 10 s
    // Kill: no stop, no further timers; the database keeps what was committed.
    deps.time.dropTimers();
    for (const stop of stops.splice(0)) {
      void stop; // the killed engine never runs its cleanup
    }
    await start(true);
    expect(await openSessions()).toBe(0); // the killed session was closed at its last checkpoint
    const closed = (await deps
      .db()
      .getFirst('SELECT counted_ms, ended_at - started_at AS span FROM usage_sessions')) as {
      counted_ms: number;
      span: number;
    };
    expect(closed).toEqual({ counted_ms: 10 * SECOND, span: 10 * SECOND });
    expect(access().usedTodayMs).toBe(10 * SECOND);
    expect(13 * SECOND - access().usedTodayMs).toBeLessThanOrEqual(5 * SECOND);
  });

  it('denies access while usage cannot be saved and counts the time once it can', async () => {
    const gate = await boot();
    await deps.time.advance(5 * SECOND);
    failSql = /daily_usage/;
    await deps.time.advance(5 * SECOND);
    expect(reasons()).toEqual(['storage']);
    expect(access().usageNotSaved).toBe(true);
    expect(gate.unmounts).toBe(1);
    expect(access().counting).toBe(false);
    await deps.time.advance(5 * SECOND); // retry fails again, nothing counted while blocked
    failSql = null;
    await deps.time.advance(5 * SECOND); // watchdog retries the save
    expect(access().decision?.allowed).toBe(true);
    expect(await storedUsage()).toBe(10 * SECOND);
    expect(gate.mounts).toBe(2);
  });

  it('clears usage during an active session without counting anything twice', async () => {
    await boot({ seed: ["INSERT INTO daily_usage VALUES ('2026-12-07', 600000)"] });
    await deps.time.advance(7 * SECOND);
    const result = await engine.store.getState().clearUsage();
    expect(result).toEqual({ ok: true });
    await settle();
    expect(access().usedTodayMs).toBe(0);
    await deps.time.advance(4 * SECOND);
    engine.coordinator.setWatchFocused(false);
    await settle();
    expect(await storedUsage()).toBe(4 * SECOND);
    expect(await openSessions()).toBe(0);
  });
});

describe('access coordinator: enforcement timing (M5.2, M5.6)', () => {
  it('blocks exactly at daily-limit exhaustion and not one millisecond before', async () => {
    const gate = await boot({ seed: [LIMIT_1_MIN] });
    await deps.time.advance(MINUTE - 1);
    expect(access().decision?.allowed).toBe(true);
    await deps.time.advance(1);
    expect(reasons()).toEqual(['limit']);
    expect(access().usedTodayMs).toBe(MINUTE);
    expect(gate.unmounts).toBe(1);
    await settle();
    expect(await storedUsage()).toBe(MINUTE);
    const decision = access().decision;
    expect(decision !== null && !decision.allowed && decision.nextAllowedAt).toBe(
      Date.parse('2026-12-08T00:00:00+09:00'),
    );
  });

  it('a late timer delays enforcement but the time is still counted exactly', async () => {
    await boot({ seed: [LIMIT_1_MIN] });
    await deps.time.advance(58 * SECOND);
    deps.time.suspend(3 * SECOND); // timers delayed past the deadline
    await deps.time.advance(0);
    expect(reasons()).toEqual(['limit']);
    expect(access().usedTodayMs).toBe(61 * SECOND);
  });

  it('blocks at the exact start of a blocked period and allows at its end', async () => {
    // Monday 12:30–12:31.
    const gate = await boot({
      now: '2026-12-07T12:29:58+09:00',
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 750, 751)',
      ],
    });
    await deps.time.advance(2 * SECOND - 1);
    expect(access().decision?.allowed).toBe(true);
    await deps.time.advance(1);
    expect(reasons()).toEqual(['schedule']);
    expect(gate.unmounts).toBe(1);
    await deps.time.advance(MINUTE - 1);
    expect(access().decision?.allowed).toBe(false);
    await deps.time.advance(1);
    expect(access().decision?.allowed).toBe(true);
    expect(gate.mounts).toBe(2);
    // Only the two seconds before the period were counted.
    expect(access().usedTodayMs).toBe(2 * SECOND);
  });

  it('handles an overnight period across midnight', async () => {
    // Monday 23:59 – Tuesday 00:01 (recurs on the start day, Monday).
    await boot({
      now: '2026-12-07T23:58:59+09:00',
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 1439, 1)',
      ],
    });
    await deps.time.advance(SECOND);
    expect(reasons()).toEqual(['schedule']);
    await deps.time.advance(MINUTE); // midnight passes while blocked
    expect(reasons()).toEqual(['schedule']);
    await deps.time.advance(MINUTE);
    expect(access().decision?.allowed).toBe(true);
    expect(deps.calendar().toLocal(deps.time.wall()).minuteOfDay).toBe(1);
  });

  it('resets the daily limit at local midnight and splits usage across it', async () => {
    const gate = await boot({
      now: '2026-12-07T23:59:30+09:00',
      seed: [LIMIT_1_MIN, "INSERT INTO daily_usage VALUES ('2026-12-07', 40000)"],
    });
    await deps.time.advance(20 * SECOND);
    expect(reasons()).toEqual(['limit']);
    await deps.time.advance(10 * SECOND - 1);
    expect(access().decision?.allowed).toBe(false);
    await deps.time.advance(1); // 00:00:00
    expect(access().decision?.allowed).toBe(true);
    expect(gate.mounts).toBe(2);
    await deps.time.advance(3 * SECOND);
    engine.coordinator.setWatchFocused(false);
    await settle();
    expect(await storedUsage('2026-12-07')).toBe(60 * SECOND);
    expect(await storedUsage('2026-12-08')).toBe(3 * SECOND);
  });

  it('with overlapping restrictions, allows only when both permit it', async () => {
    // Limit used up and a blocked period until 13:00: blocked until midnight, by the limit.
    await boot({
      seed: [
        LIMIT_1_MIN,
        "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)",
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 690, 780)',
      ],
    });
    expect(reasons()).toEqual(['schedule', 'limit']);
    const decision = access().decision;
    expect(decision !== null && !decision.allowed && decision.nextAllowedAt).toBe(
      Date.parse('2026-12-08T00:00:00+09:00'),
    );
    await deps.time.advance(HOUR);
    expect(reasons()).toEqual(['limit']);
  });

  it('applies settings changes immediately', async () => {
    const gate = await boot({ seed: ["INSERT INTO daily_usage VALUES ('2026-12-07', 120000)"] });
    expect(access().decision?.allowed).toBe(true);
    await engine.store.getState().saveDailyLimit({ enabled: true, minutes: 1 });
    await settle();
    expect(reasons()).toEqual(['limit']);
    expect(gate.unmounts).toBe(1);
    await engine.store.getState().saveDailyLimit({ enabled: false, minutes: 1 });
    await settle();
    expect(access().decision?.allowed).toBe(true);
  });

  it('re-evaluates on resume because timers did not run in the background', async () => {
    // Blocked period 12:10–13:00 starts while the app is in the background.
    const gate = await boot({
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 730, 780)',
      ],
    });
    deps.fakeLifecycle.set('background');
    await settle();
    expect(deps.time.pendingTimers()).toBe(0);
    deps.time.suspend(15 * MINUTE);
    deps.fakeLifecycle.set('active');
    await settle();
    expect(reasons()).toEqual(['schedule']);
    expect(gate.unmounts).toBe(1);
    expect(access().usedTodayMs).toBe(0);
  });
});

describe('access coordinator: clock and time-zone changes (M5.2, M5.6)', () => {
  it('detects a manual clock change within one checkpoint interval', async () => {
    // Blocked 14:00–15:00; the user sets the clock forward from 12:00 to 14:30.
    await boot({
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 840, 900)',
      ],
    });
    await deps.time.advance(SECOND);
    deps.time.shiftWall(2.5 * HOUR);
    await deps.time.advance(5 * SECOND);
    expect(reasons()).toEqual(['schedule']);
    // The jump itself added no usage.
    expect(access().usedTodayMs).toBeLessThanOrEqual(6 * SECOND);
  });

  it('a clock set back re-opens access only through the normal rules and adds no usage', async () => {
    await boot({
      now: '2026-12-07T14:30:00+09:00',
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 840, 900)',
      ],
    });
    expect(reasons()).toEqual(['schedule']);
    deps.time.shiftWall(-2 * HOUR);
    await deps.time.advance(5 * SECOND);
    expect(access().decision?.allowed).toBe(true);
    expect(access().usedTodayMs).toBe(0);
  });

  it('applies a time-zone change at the next evaluation', async () => {
    // Daily 10:00–11:00. 12:00 in Tokyo is 10:00 in Bangkok.
    await boot({
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 127, 600, 660)',
      ],
    });
    expect(access().decision?.allowed).toBe(true);
    deps.setTimeZone('Asia/Bangkok');
    await deps.time.advance(5 * SECOND);
    expect(reasons()).toEqual(['schedule']);
  });

  it('counts real elapsed time across a DST change and blocks at the local start', async () => {
    // New York, Sunday 2026-03-08: 02:00 becomes 03:00. Blocked Sun 03:00–04:00.
    await boot({
      now: '2026-03-08T01:59:50-05:00',
      timeZone: 'America/New_York',
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 64, 180, 240)',
      ],
    });
    await deps.time.advance(10 * SECOND - 1);
    expect(access().decision?.allowed).toBe(true);
    await deps.time.advance(1); // 03:00 EDT, ten real seconds later
    expect(reasons()).toEqual(['schedule']);
    expect(access().usedTodayMs).toBe(10 * SECOND);
  });
});

describe('nextDeadline', () => {
  const calendar = zoneCalendar('Asia/Tokyo');
  const now = Date.parse('2026-12-07T12:00:00+09:00');

  it('uses the limit only while counting', () => {
    const decision = { allowed: true as const, remainingMs: 30_000, nextScheduleStart: null };
    expect(nextDeadline({ now, decision, counting: true, calendar })).toBe(now + 30_000);
    expect(nextDeadline({ now, decision, counting: false, calendar })).toBe(
      Date.parse('2026-12-08T00:00:00+09:00'),
    );
  });

  it('uses the next allowed time or midnight while blocked', () => {
    const until = Date.parse('2026-12-07T13:00:00+09:00');
    expect(
      nextDeadline({
        now,
        decision: { allowed: false, reasons: ['schedule'], nextAllowedAt: until },
        counting: false,
        calendar,
      }),
    ).toBe(until);
    expect(
      nextDeadline({
        now,
        decision: { allowed: false, reasons: ['storage'], nextAllowedAt: null },
        counting: false,
        calendar,
      }),
    ).toBe(Date.parse('2026-12-08T00:00:00+09:00'));
  });
});

describe('access coordinator: events during an evaluation', () => {
  it('does not start counting after the app left the foreground during an evaluation', async () => {
    deps = createTestDeps();
    const store = createWellbeingEngine(deps).store;
    await store.getState().load();
    const calls: boolean[] = [];
    let release: (() => void) | null = null;
    let counting = false;
    const tracker: UsageTracker = {
      initialize: async () => undefined,
      setCounting: async (next) => {
        calls.push(next);
        counting = next;
      },
      flush: async () => undefined,
      usedMs: () =>
        new Promise<number>((resolve) => {
          release = () => resolve(0);
        }),
      clearUsage: async () => undefined,
      reset: async () => undefined,
      isCounting: () => counting,
      health: () => 'ok',
      unsavedMs: () => 0,
    };
    const coordinator = createAccessCoordinator({
      clock: deps.clock,
      monotonic: deps.monotonic,
      scheduler: deps.scheduler,
      calendar: deps.calendar,
      lifecycle: deps.fakeLifecycle,
      store,
      tracker,
    });
    coordinator.setWatchFocused(true);
    coordinator.setBrowserMounted(true);
    stops.push(coordinator.start());
    await settle();
    expect(release).not.toBeNull(); // the evaluation waits for the usage read
    deps.fakeLifecycle.set('background'); // arrives while the evaluation is suspended
    (release as unknown as () => void)();
    await settle();
    (release as unknown as () => void)(); // the lifecycle evaluation's read
    await settle();
    expect(calls).not.toContain(true);
    expect(coordinator.state.getState().counting).toBe(false);
  });

  it('distrusts the decision after the background until an evaluation begun after the return ends', async () => {
    deps = createTestDeps();
    const store = createWellbeingEngine(deps).store;
    await store.getState().load();
    const reads: (() => void)[] = [];
    let counting = false;
    const tracker: UsageTracker = {
      initialize: async () => undefined,
      setCounting: async (next) => {
        counting = next;
      },
      flush: async () => undefined,
      usedMs: () => new Promise<number>((resolve) => reads.push(() => resolve(0))),
      clearUsage: async () => undefined,
      reset: async () => undefined,
      isCounting: () => counting,
      health: () => 'ok',
      unsavedMs: () => 0,
    };
    const coordinator = createAccessCoordinator({
      clock: deps.clock,
      monotonic: deps.monotonic,
      scheduler: deps.scheduler,
      calendar: deps.calendar,
      lifecycle: deps.fakeLifecycle,
      store,
      tracker,
    });
    const state = () => coordinator.state.getState();
    const releaseRead = async () => {
      reads.shift()?.();
      await settle();
    };
    coordinator.setWatchFocused(true);
    coordinator.setBrowserMounted(true);
    stops.push(coordinator.start());
    await settle();
    await releaseRead();
    expect(state().decision?.allowed).toBe(true);
    expect(state().revalidating).toBe(false);

    deps.fakeLifecycle.set('background');
    expect(state().revalidating).toBe(true);
    await settle(); // the background evaluation now waits for its read
    deps.fakeLifecycle.set('active');
    // The decision from before the background is still published, but not trusted.
    expect(state().decision?.allowed).toBe(true);
    expect(state().revalidating).toBe(true);
    await releaseRead(); // the evaluation that began in the background ends
    expect(state().revalidating).toBe(true);
    await releaseRead(); // the evaluation begun after the return ends
    expect(state().revalidating).toBe(false);
  });
});

describe('access coordinator: unresponsive storage (M6.1)', () => {
  it('withdraws access when an evaluation does not finish, and recovers', async () => {
    const gate = await boot();
    await deps.time.advance(5 * SECOND);
    expect(await storedUsage()).toBe(5 * SECOND);
    const release = holdStatements(/^BEGIN/i); // the next checkpoint write never answers
    await deps.time.advance(5 * SECOND);
    expect(access().decision?.allowed).toBe(true); // within the time limit
    await deps.time.advance(EVALUATION_TIMEOUT_MS);
    expect(access().status).toBe('error');
    expect(access().errorCode).toBe('timeout');
    expect(access().decision?.allowed).toBe(false);
    expect(access().counting).toBe(false);
    expect(gate.unmounts).toBe(1);

    release();
    await settle();
    expect(access().status).toBe('ready');
    expect(access().decision?.allowed).toBe(true);
    expect(gate.mounts).toBe(2);
    // The evaluation that hung began at 10 s, so access was withdrawn at 20 s. The browser was
    // present until then: counted up to 20 s, exactly once.
    expect(await storedUsage()).toBe(20 * SECOND);
  });

  it('discards the late result of an evaluation that exceeded the time limit', async () => {
    // Monday 12:01–13:00 blocked; the app starts at 12:00.
    const gate = await boot({
      seed: [
        'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 721, 780)',
      ],
    });
    await deps.time.advance(50 * SECOND);
    const release = holdStatements(/^BEGIN/i);
    // The evaluation at 12:00:55 hangs; the period starts at 12:01 and its deadline waits behind it.
    await deps.time.advance(5 * SECOND + EVALUATION_TIMEOUT_MS);
    expect(access().errorCode).toBe('timeout');
    expect(gate.unmounts).toBe(1);
    release();
    await settle();
    // The hung evaluation decided "allowed" from its 12:00:55 clock reading; that decision is never
    // published, so the browser does not come back. The next evaluation blocks.
    expect(reasons()).toEqual(['schedule']);
    expect(gate.mounts).toBe(1);
  });
  it('does not time out an evaluation because JavaScript itself was stalled', async () => {
    const gate = await boot();
    const release = holdStatements(/^BEGIN/i);
    await deps.time.advance(5 * SECOND); // this evaluation waits for storage
    deps.time.suspend(40 * SECOND); // a frozen process: the clocks move, no timer runs
    await deps.time.advance(0); // the evaluation timer fires 40 s late
    expect(access().status).toBe('ready');
    release(); // storage had answered meanwhile
    await settle();
    expect(access().status).toBe('ready');
    expect(access().decision?.allowed).toBe(true);
    expect(gate.unmounts).toBe(0);
  });

  it('still times out after a stall if storage keeps not answering', async () => {
    await boot();
    const release = holdStatements(/^BEGIN/i);
    await deps.time.advance(5 * SECOND);
    deps.time.suspend(40 * SECOND);
    await deps.time.advance(0);
    expect(access().status).toBe('ready');
    await deps.time.advance(EVALUATION_TIMEOUT_MS);
    expect(access().errorCode).toBe('timeout');
    release();
    await settle();
    expect(access().status).toBe('ready');
  });
});

describe('access coordinator: restarts (M6.1)', () => {
  it('keeps storage and usage when started again after a stop (development refresh)', async () => {
    const gate = await boot();
    await deps.time.advance(3 * SECOND);
    // Fast Refresh re-runs the provider effect on the same engine: stop, then start.
    stops.pop()?.();
    stops.push(engine.start());
    await settle();
    expect(deps.openCount()).toBe(1);
    expect(await storedUsage()).toBe(3 * SECOND); // saved by the stop, not discarded
    expect(access().status).toBe('ready');
    expect(gate.unmounts).toBe(0);
    await deps.time.advance(5 * SECOND);
    expect(await usedNow()).toBe(8 * SECOND);
    expect(await openSessions()).toBe(1);
  });
});
