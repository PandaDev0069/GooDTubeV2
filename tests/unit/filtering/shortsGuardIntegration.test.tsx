import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen as WatchScreen } from '@/features/browser/components/BrowserScreen';
import { HEALTH_TIMEOUT_MS } from '@/features/filtering/integration/health';
import { NOTICE_MS, RECOVERY_WATCHDOG_MS } from '@/features/filtering/integration/useShortsGuard';
import { SHORTS_RULES } from '@/features/filtering/shorts/rules';

const mockGoBack = jest.fn();
const mockInject = jest.fn();
const mockStopLoading = jest.fn();
let mockMountCount = 0;

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  function WebView({ ref, ...props }: { ref?: unknown } & Record<string, unknown>) {
    React.useImperativeHandle(ref, () => ({
      reload: jest.fn(),
      goBack: mockGoBack,
      injectJavaScript: mockInject,
      stopLoading: mockStopLoading,
    }));
    React.useEffect(() => {
      mockMountCount += 1;
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
});

const SHORTS = 'https://m.youtube.com/shorts/aaaaaaaaaa1';
const HOME = 'https://m.youtube.com/';
const NOTICE = "Shorts aren't available in GooDTube";

beforeEach(() => {
  jest.useFakeTimers();
  mockGoBack.mockClear();
  mockInject.mockClear();
  mockStopLoading.mockClear();
  mockMountCount = 0;
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function renderWatch() {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <WatchScreen />
    </SafeAreaProvider>,
  );
}

// The recovery cover is modal, which correctly hides the page from accessibility queries.
const webView = () => screen.getByTestId('webview', { includeHiddenElements: true });

async function call(prop: string, arg: unknown): Promise<unknown> {
  let result: unknown;
  await act(async () => {
    result = (webView().props[prop] as (a: unknown) => unknown)(arg);
  });
  return result;
}

const navigate = (url: string, canGoBack = true) =>
  call('onNavigationStateChange', {
    url,
    canGoBack,
    loading: false,
    title: '',
    navigationType: 'other',
  });
const loaded = (url: string) => call('onLoad', { nativeEvent: { url } });
const message = (data: unknown, url = HOME) => call('onMessage', { nativeEvent: { data, url } });
const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

const healthMessage = JSON.stringify({
  source: 'goodtube-filter',
  v: 1,
  type: 'health',
  version: SHORTS_RULES.version,
  ok: true,
  has: true,
  css: true,
  blocked: false,
  items: 1,
  navigation: 1,
  channelTabs: 0,
  unmarked: 0,
  clicks: 0,
  batches: 1,
  nodes: 1,
  maxMs: 0.1,
  totalMs: 0.1,
});

describe('script injection', () => {
  it('passes the filter script to the WebView at document start, main frame only', async () => {
    await renderWatch();
    const script = webView().props.injectedJavaScriptBeforeContentLoaded as string;
    expect(script).toContain(SHORTS_RULES.version);
    expect(webView().props.injectedJavaScriptBeforeContentLoadedForMainFrameOnly).toBe(true);
  });

  it('re-injects after a YouTube page load, never after a sign-in page load', async () => {
    await renderWatch();
    await loaded('https://accounts.google.com/ServiceLogin');
    expect(mockInject).not.toHaveBeenCalled();
    await loaded(HOME);
    expect(mockInject).toHaveBeenCalledTimes(1);
    expect(mockInject.mock.calls[0]?.[0]).toContain(SHORTS_RULES.version);
  });
});

describe('layer 1: navigation veto', () => {
  it('denies a Shorts URL and shows a short notice, without the external prompt', async () => {
    await renderWatch();
    expect(await call('onShouldStartLoadWithRequest', { url: SHORTS, isTopFrame: true })).toBe(
      false,
    );
    expect(screen.getByText(NOTICE)).toBeOnTheScreen();
    expect(Alert.alert).not.toHaveBeenCalled();
    await advance(NOTICE_MS + 10);
    expect(screen.queryByText(NOTICE)).not.toBeOnTheScreen();
  });

  it('allows ordinary watch pages', async () => {
    await renderWatch();
    expect(
      await call('onShouldStartLoadWithRequest', {
        url: 'https://m.youtube.com/watch?v=x&feature=shorts',
        isTopFrame: true,
      }),
    ).toBe(true);
  });

  it('ignores a new window for a Shorts URL', async () => {
    await renderWatch();
    await call('onOpenWindow', { nativeEvent: { targetUrl: SHORTS } });
    expect(webView().props.source).toEqual({ uri: HOME });
  });
});

describe('layer 3: detection and recovery', () => {
  it('covers the page, pauses media and goes back when a Shorts route is reported', async () => {
    await renderWatch();
    await navigate(SHORTS, true);
    expect(screen.getByText('Returning to the previous page.')).toBeOnTheScreen();
    expect(mockStopLoading).toHaveBeenCalled();
    expect(mockInject.mock.calls.some(([s]) => String(s).includes('pause()'))).toBe(true);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    await navigate('https://m.youtube.com/watch?v=x');
    expect(screen.queryByText('Returning to the previous page.')).not.toBeOnTheScreen();
  });

  it('acts once for duplicate reports of the same navigation', async () => {
    await renderWatch();
    await navigate(SHORTS, true);
    await navigate(SHORTS, true);
    await navigate(SHORTS, true);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('loads a fresh home page when there is no history', async () => {
    await renderWatch();
    await navigate(SHORTS, false);
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(mockMountCount).toBe(2);
    expect(webView().props.source).toEqual({ uri: HOME });
  });

  it('escalates to the home page when going back did not leave Shorts (watchdog)', async () => {
    await renderWatch();
    await navigate(SHORTS, true);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    await advance(RECOVERY_WATCHDOG_MS + 10);
    expect(mockMountCount).toBe(2);
  });

  it('stops after repeated Shorts redirects and lets the user continue', async () => {
    await renderWatch();
    for (let i = 0; i < 4; i++) {
      await navigate(`https://m.youtube.com/shorts/aaaaaaaaa0${i}`, true);
      await navigate(HOME);
    }
    expect(
      screen.getByText('This page kept opening Shorts, so GooDTube stopped here.'),
    ).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(screen.getByRole('button', { name: 'Go to home page' }).props.style)
        .minHeight,
    ).toBeGreaterThanOrEqual(48);
    const mounts = mockMountCount;
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Go to home page' }));
    });
    expect(mockMountCount).toBe(mounts + 1);
    expect(screen.queryByText(/kept opening Shorts/)).not.toBeOnTheScreen();
  });

  it('acts on a page route hint only when the WebView URL is a Shorts route', async () => {
    await renderWatch();
    const hint = JSON.stringify({ source: 'goodtube-filter', v: 1, type: 'route', kind: 'player' });
    await message(hint, HOME);
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(screen.queryByText('Returning to the previous page.')).not.toBeOnTheScreen();
    await call('onNavigationStateChange', { url: HOME, canGoBack: true });
    await message(hint, SHORTS);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});

describe('filter health (fail closed)', () => {
  it('covers the page when a YouTube page reports no filter in time', async () => {
    await renderWatch();
    await loaded(HOME);
    await advance(HEALTH_TIMEOUT_MS + 10);
    expect(screen.getByText("The Shorts filter isn't running")).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(screen.getByRole('button', { name: 'Reload home page' }).props.style)
        .minHeight,
    ).toBeGreaterThanOrEqual(48);
    const mounts = mockMountCount;
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Reload home page' }));
    });
    expect(mockMountCount).toBe(mounts + 1);
  });

  it('stays clear when the page script reports', async () => {
    await renderWatch();
    await loaded(HOME);
    await message(healthMessage);
    await advance(HEALTH_TIMEOUT_MS + 10);
    expect(screen.queryByText("The Shorts filter isn't running")).not.toBeOnTheScreen();
  });

  it('does not wait for a report on sign-in pages', async () => {
    await renderWatch();
    await loaded('https://accounts.google.com/ServiceLogin');
    await advance(HEALTH_TIMEOUT_MS + 10);
    expect(screen.queryByText("The Shorts filter isn't running")).not.toBeOnTheScreen();
  });

  it('ignores untrusted messages', async () => {
    await renderWatch();
    await loaded(HOME);
    await message('{"type":"health","ok":true}');
    await message(JSON.stringify({ source: 'goodtube-filter', v: 1, type: 'eval', code: 'x' }));
    await advance(HEALTH_TIMEOUT_MS + 10);
    expect(screen.getByText("The Shorts filter isn't running")).toBeOnTheScreen();
  });

  it('shows the notice for a cancelled tap reported by the page', async () => {
    await renderWatch();
    await message(JSON.stringify({ source: 'goodtube-filter', v: 1, type: 'blocked-click' }));
    expect(screen.getByText(NOTICE)).toBeOnTheScreen();
  });
});
