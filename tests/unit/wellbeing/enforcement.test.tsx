import path from 'node:path';

import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { EVALUATION_TIMEOUT_MS } from '@/features/wellbeing/policy/accessCoordinator';
import { STORAGE_LOAD_TIMEOUT_MS } from '@/features/wellbeing/state/wellbeingStore';

import { settle } from '../../support/fakeTime';
import { createTestDeps, type TestDeps } from '../../support/wellbeingDeps';

const APP_DIR = path.resolve(__dirname, '../../../src/app');
const HOME = 'https://m.youtube.com/';
const WATCH_URL = 'https://m.youtube.com/watch?v=abcdefghijk';

let mockDeps: TestDeps;
let mockMounts: { source: unknown }[] = [];
let mockUnmountCount = 0;

// Stand-in WebView that records every instance, so tests can prove the browser (and with it all
// page audio and video) is removed, not merely hidden.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  function WebView({ ref, ...props }: { ref?: unknown } & Record<string, unknown>) {
    React.useImperativeHandle(ref, () => ({
      reload: jest.fn(),
      goBack: jest.fn(),
      injectJavaScript: jest.fn(),
      stopLoading: jest.fn(),
    }));
    React.useEffect(() => {
      mockMounts.push({ source: props.source });
      return () => {
        mockUnmountCount += 1;
      };
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
});

let mockWindow = { width: 390, height: 844 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ ...mockWindow, scale: 3, fontScale: 1 }),
}));

jest.mock('@/features/wellbeing/state/productionDeps', () => ({
  createProductionDeps: () => mockDeps,
}));

const LIMIT_1_MIN = 'UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 1';

beforeEach(() => {
  mockWindow = { width: 390, height: 844 };
  mockDeps = createTestDeps({ now: Date.parse('2026-12-07T12:00:00+09:00') });
  mockMounts = [];
  mockUnmountCount = 0;
});

async function render(...seed: string[]) {
  if (seed.length > 0) {
    await mockDeps.seed(...seed);
  }
  const router = await renderRouter(APP_DIR);
  await act(async () => {
    await settle();
  });
  return router;
}

async function advance(ms: number) {
  await act(async () => {
    await mockDeps.time.advance(ms);
  });
}

async function lifecycle(state: 'active' | 'background') {
  await act(async () => {
    mockDeps.fakeLifecycle.set(state);
    await settle();
  });
}

function webViewCount(): number {
  return screen.queryAllByTestId('webview', { includeHiddenElements: true }).length;
}

describe('Watch access enforcement (M5.3, M5.4)', () => {
  it('never mounts the browser when the app starts blocked', async () => {
    await render(LIMIT_1_MIN, "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)");
    expect(mockMounts).toHaveLength(0);
    expect(screen.getByRole('header', { name: 'Watch is blocked' })).toBeOnTheScreen();
    expect(screen.getByText('The daily limit is reached.')).toBeOnTheScreen();
    expect(screen.getByText('In 12 h')).toBeOnTheScreen();
    expect(screen.getByText('Tomorrow at 00:00')).toBeOnTheScreen();
    expect(screen.getByLabelText('Used: 1 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Daily limit: 1 min')).toBeOnTheScreen();
    // No override of any kind.
    expect(screen.queryByRole('button', { name: /snooze|continue|override|unlock/i })).toBeNull();
  });

  it('removes the WebView when the daily limit runs out during playback', async () => {
    await render(LIMIT_1_MIN);
    expect(webViewCount()).toBe(1);
    await advance(59_999);
    expect(webViewCount()).toBe(1);
    await advance(1);
    expect(webViewCount()).toBe(0);
    expect(mockUnmountCount).toBe(1);
    expect(screen.getByRole('header', { name: 'Watch is blocked' })).toBeOnTheScreen();
  });

  it('keeps Usage and Settings available while Watch is blocked', async () => {
    const router = await render(
      LIMIT_1_MIN,
      "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)",
    );
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Open settings' }));
    });
    expect(router.getPathname()).toBe('/settings');
    expect(await screen.findByRole('header', { name: 'Daily limit' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /^Watch, tab/ }));
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'View usage' }));
    });
    expect(router.getPathname()).toBe('/usage');
    expect(await screen.findByText('Watch is blocked')).toBeOnTheScreen();
    expect(mockMounts).toHaveLength(0);
  });

  it('sends unknown app links to the gated Watch tab', async () => {
    await mockDeps.seed(LIMIT_1_MIN, "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)");
    const router = await renderRouter(APP_DIR, { initialUrl: '/watch?v=abcdefghijk' });
    await act(async () => {
      await settle();
    });
    expect(router.getPathname()).toBe('/');
    expect(screen.getByRole('header', { name: 'Watch is blocked' })).toBeOnTheScreen();
    expect(mockMounts).toHaveLength(0);
  });

  it('returns at the home page when the restriction ends, with nothing playing', async () => {
    // Monday 12:00–12:01 blocked.
    await render(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 720, 721)',
    );
    expect(mockMounts).toHaveLength(0);
    expect(screen.getByText('In 1 min')).toBeOnTheScreen();
    await advance(60_000);
    expect(webViewCount()).toBe(1);
    expect(mockMounts).toEqual([{ source: { uri: HOME } }]);
    expect(screen.getByTestId('webview').props.mediaPlaybackRequiresUserAction).toBe(true);
  });

  it('removes the WebView in the background and reopens the last page on return', async () => {
    await render();
    await act(async () => {
      screen.getByTestId('webview').props.onNavigationStateChange({
        url: WATCH_URL,
        canGoBack: true,
        loading: false,
        title: '',
        navigationType: 'other',
      });
    });
    await lifecycle('background');
    expect(webViewCount()).toBe(0);
    expect(screen.getByTestId('browser-suspended', { includeHiddenElements: true })).toBeTruthy();
    await lifecycle('active');
    expect(webViewCount()).toBe(1);
    expect(mockMounts.at(-1)).toEqual({ source: { uri: WATCH_URL } });
  });

  const navigate = async (url: string) => {
    await act(async () => {
      screen.getByTestId('webview', { includeHiddenElements: true }).props.onNavigationStateChange({
        url,
        canGoBack: true,
        loading: false,
        title: '',
        navigationType: 'other',
      });
    });
  };

  it('does not reopen a Shorts route after the background', async () => {
    await render();
    await navigate(WATCH_URL);
    await navigate('https://m.youtube.com/shorts/abcdefghijk');
    await lifecycle('background');
    await lifecycle('active');
    expect(mockMounts.at(-1)).toEqual({ source: { uri: WATCH_URL } });
  });

  it('keeps a sign-in page through the background instead of restarting it (M6.3)', async () => {
    await render();
    await navigate(WATCH_URL);
    await navigate('https://accounts.google.com/v3/signin/challenge');
    await lifecycle('background');
    expect(webViewCount()).toBe(1);
    expect(screen.getByTestId('browser-suspended-cover')).toBeOnTheScreen();
    await lifecycle('active');
    expect(mockMounts).toHaveLength(1);
    expect(mockUnmountCount).toBe(0);
    expect(screen.queryByTestId('browser-suspended-cover')).not.toBeOnTheScreen();
  });

  it('enforces a block that began in the background as soon as the app returns', async () => {
    let hold: Promise<void> | undefined;
    let release: () => void = () => undefined;
    mockDeps = createTestDeps({
      now: Date.parse('2026-12-07T12:00:00+09:00'),
      connection: { before: (sql) => (/^BEGIN/i.test(sql) ? hold : undefined) },
    });
    // Monday 12:10–13:00 blocked; the app is in the background at 12:10.
    await render(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 730, 780)',
    );
    await advance(1_000);
    // From here usage writes are slow (as on a device), so the evaluations after the background
    // wait behind the checkpoint written when counting stops.
    hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    await lifecycle('background');
    mockDeps.time.suspend(15 * 60_000);
    await lifecycle('active');
    // The decision from before the background is still published; it must not bring the browser
    // back while the policy is evaluated again.
    expect(webViewCount()).toBe(0);
    expect(mockMounts).toHaveLength(1);
    hold = undefined;
    await act(async () => {
      release();
      await settle();
    });
    expect(webViewCount()).toBe(0);
    expect(screen.getByRole('header', { name: 'Watch is blocked' })).toBeOnTheScreen();
    expect(mockMounts).toHaveLength(1); // only the original instance, never a new one
  });

  it('shows a loading state and no browser until the policy is known', async () => {
    mockDeps.failOpen(true);
    await renderRouter(APP_DIR);
    // The first render happens before storage has answered.
    expect(mockMounts).toHaveLength(0);
    await act(async () => {
      await settle();
    });
    expect(screen.getByRole('header', { name: 'Watch is unavailable' })).toBeOnTheScreen();
    expect(screen.getByText(/Local data could not be opened/)).toBeOnTheScreen();
    mockDeps.failOpen(false);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      await settle();
    });
    expect(webViewCount()).toBe(1);
  });

  it('shows a storage error with Try again when storage never answers (M6.1)', async () => {
    const held = mockDeps.holdOpen();
    await render();
    expect(screen.getByRole('header', { name: 'Checking viewing limits' })).toBeOnTheScreen();
    await advance(STORAGE_LOAD_TIMEOUT_MS);
    expect(screen.getByRole('header', { name: 'Watch is unavailable' })).toBeOnTheScreen();
    expect(screen.getByText(/did not respond in time/)).toBeOnTheScreen();
    expect(mockMounts).toHaveLength(0);

    // Try again while the first open is still pending: still blocked, and no second open.
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      await settle();
    });
    expect(mockDeps.openCount()).toBe(1);
    expect(webViewCount()).toBe(0);

    await act(async () => {
      held.release();
      await settle();
    });
    expect(webViewCount()).toBe(1);
    expect(mockDeps.openCount()).toBe(1);
  });

  it('removes the browser when storage stops answering during use (M6.1)', async () => {
    let hold: Promise<void> | undefined;
    let release: () => void = () => undefined;
    mockDeps = createTestDeps({
      now: Date.parse('2026-12-07T12:00:00+09:00'),
      connection: { before: (sql) => (/^BEGIN/i.test(sql) ? hold : undefined) },
    });
    await render();
    expect(webViewCount()).toBe(1);
    hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    await advance(5_000); // the checkpoint write never answers
    expect(webViewCount()).toBe(1);
    await advance(EVALUATION_TIMEOUT_MS);
    expect(webViewCount()).toBe(0);
    expect(screen.getByRole('header', { name: 'Watch is unavailable' })).toBeOnTheScreen();
    expect(screen.getByText(/did not respond in time/)).toBeOnTheScreen();

    hold = undefined;
    await act(async () => {
      release();
      await settle();
    });
    expect(webViewCount()).toBe(1);
  });
});

describe('tab bar in landscape (M7.2)', () => {
  // A hidden tab bar (display: none) is out of the accessibility tree, so its tabs are not found.
  const tabShown = (name: string) =>
    screen.queryByRole('button', { name: new RegExp(`^${name}, tab, [1-3] of 3$`) }) !== null;

  it('hides the tab bar over the browser, leaving the height to the video', async () => {
    mockWindow = { width: 844, height: 390 };
    await render();
    expect(webViewCount()).toBe(1);
    expect(tabShown('Usage')).toBe(false);
  });

  it('keeps the tab bar over the blocked screen, so Usage and Settings stay one tap away', async () => {
    mockWindow = { width: 844, height: 390 };
    await render(LIMIT_1_MIN, "INSERT INTO daily_usage VALUES ('2026-12-07', 60000)");
    expect(screen.getByRole('header', { name: 'Watch is blocked' })).toBeOnTheScreen();
    expect(tabShown('Usage')).toBe(true);
    expect(tabShown('Settings')).toBe(true);
  });

  it('shows the tab bar again when the limit closes Watch in landscape', async () => {
    mockWindow = { width: 844, height: 390 };
    await render(LIMIT_1_MIN);
    expect(tabShown('Usage')).toBe(false);
    await advance(60_000);
    expect(webViewCount()).toBe(0);
    expect(tabShown('Usage')).toBe(true);
  });
});
