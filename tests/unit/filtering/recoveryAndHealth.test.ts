import type { FilterHealthReport } from '@/features/filtering/bridge/filterMessages';
import { filterHealthReducer, initialFilterHealth } from '@/features/filtering/integration/health';
import {
  DUPLICATE_EVENT_MS,
  initialRecoveryState,
  MAX_RECOVERY_ATTEMPTS,
  onAllowedPage,
  onShortsDetected,
  RECOVERY_WINDOW_MS,
  resetRecovery,
} from '@/features/filtering/integration/recovery';

describe('recovery', () => {
  it('goes back first when there is page history', () => {
    const r = onShortsDetected(initialRecoveryState, { key: 'a', now: 1000, canGoBack: true });
    expect(r.action).toBe('go-back');
    expect(r.state.phase).toBe('recovering');
  });

  it('goes home without page history', () => {
    expect(
      onShortsDetected(initialRecoveryState, { key: 'a', now: 0, canGoBack: false }).action,
    ).toBe('go-home');
  });

  it('ignores duplicate reports of the same navigation', () => {
    const first = onShortsDetected(initialRecoveryState, { key: 'a', now: 0, canGoBack: true });
    const dup = onShortsDetected(first.state, {
      key: 'a',
      now: DUPLICATE_EVENT_MS - 1,
      canGoBack: true,
    });
    expect(dup.action).toBe('none');
  });

  it('escalates to home when going back lands on another Shorts route', () => {
    const first = onShortsDetected(initialRecoveryState, { key: 'a', now: 0, canGoBack: true });
    const second = onShortsDetected(first.state, { key: 'b', now: 200, canGoBack: true });
    expect(second.action).toBe('go-home');
  });

  it('escalates on the watchdog even for the same route', () => {
    const first = onShortsDetected(initialRecoveryState, { key: 'a', now: 0, canGoBack: true });
    const forced = onShortsDetected(first.state, {
      key: 'a',
      now: 100,
      canGoBack: true,
      force: true,
    });
    expect(forced.action).toBe('go-home');
  });

  it('stops after repeated attempts within the window (no redirect loop)', () => {
    let state = initialRecoveryState;
    const actions: string[] = [];
    for (let i = 0; i <= MAX_RECOVERY_ATTEMPTS; i++) {
      const r = onShortsDetected(state, { key: `k${i}`, now: i * 1000, canGoBack: true });
      actions.push(r.action);
      state = onAllowedPage(r.state);
    }
    expect(actions).toEqual(['go-back', 'go-home', 'go-home', 'stop']);
    expect(
      onShortsDetected({ ...state, phase: 'stopped' }, { key: 'z', now: 5000, canGoBack: true })
        .action,
    ).toBe('none');
  });

  it('forgets old attempts after the window', () => {
    let state = initialRecoveryState;
    for (let i = 0; i < MAX_RECOVERY_ATTEMPTS; i++) {
      state = onAllowedPage(
        onShortsDetected(state, { key: `k${i}`, now: i, canGoBack: false }).state,
      );
    }
    const later = onShortsDetected(state, {
      key: 'x',
      now: RECOVERY_WINDOW_MS + 10,
      canGoBack: true,
    });
    expect(later.action).toBe('go-back');
  });

  it('returns to idle on an ordinary page and resets on request', () => {
    const r = onShortsDetected(initialRecoveryState, { key: 'a', now: 0, canGoBack: true });
    expect(onAllowedPage(r.state).phase).toBe('idle');
    expect(resetRecovery()).toEqual(initialRecoveryState);
  });
});

const report = (overrides: Partial<FilterHealthReport> = {}): FilterHealthReport => ({
  type: 'health',
  version: 'v1',
  ok: true,
  has: true,
  css: true,
  blocked: false,
  items: 0,
  navigation: 0,
  channelTabs: 0,
  unmarked: 0,
  clicks: 0,
  batches: 0,
  nodes: 0,
  maxMs: 0,
  totalMs: 0,
  ...overrides,
});

describe('filter health', () => {
  it('is active after a matching report', () => {
    const s = filterHealthReducer(initialFilterHealth, {
      type: 'report',
      report: report(),
      expectedVersion: 'v1',
    });
    expect(s.status).toBe('active');
  });

  it('is degraded on a failure report or a different rule version', () => {
    expect(
      filterHealthReducer(initialFilterHealth, {
        type: 'report',
        report: report({ ok: false }),
        expectedVersion: 'v1',
      }).status,
    ).toBe('degraded');
    expect(
      filterHealthReducer(initialFilterHealth, {
        type: 'report',
        report: report({ version: 'v0' }),
        expectedVersion: 'v1',
      }).status,
    ).toBe('degraded');
  });

  it('is degraded when a YouTube page loads and no report follows in time', () => {
    const loaded = filterHealthReducer(initialFilterHealth, {
      type: 'pageLoaded',
      filterable: true,
    });
    expect(loaded.status).toBe('initializing');
    expect(filterHealthReducer(loaded, { type: 'timeout' }).status).toBe('degraded');
  });

  it('a timeout after a report does nothing', () => {
    const loaded = filterHealthReducer(initialFilterHealth, {
      type: 'pageLoaded',
      filterable: true,
    });
    const reported = filterHealthReducer(loaded, {
      type: 'report',
      report: report(),
      expectedVersion: 'v1',
    });
    expect(filterHealthReducer(reported, { type: 'timeout' }).status).toBe('active');
  });

  it('is inactive on sign-in and other non-YouTube pages', () => {
    const s = filterHealthReducer(initialFilterHealth, { type: 'pageLoaded', filterable: false });
    expect(s.status).toBe('inactive');
    expect(filterHealthReducer(s, { type: 'timeout' }).status).toBe('inactive');
  });

  it('stays active across page loads while reports keep coming', () => {
    const active = filterHealthReducer(initialFilterHealth, {
      type: 'report',
      report: report(),
      expectedVersion: 'v1',
    });
    expect(filterHealthReducer(active, { type: 'pageLoaded', filterable: true }).status).toBe(
      'active',
    );
  });
});
