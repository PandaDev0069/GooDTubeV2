import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, BackHandler, Linking, StyleSheet, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen as WatchScreen } from '@/features/browser/components/BrowserScreen';

const mockReload = jest.fn();
const mockGoBack = jest.fn();
const mockInject = jest.fn();
const mockStopLoading = jest.fn();
let mockMountCount = 0;

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  function WebView({ ref, ...props }: { ref?: unknown } & Record<string, unknown>) {
    React.useImperativeHandle(ref, () => ({
      reload: mockReload,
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

let mockWindow = { width: 390, height: 844 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ ...mockWindow, scale: 3, fontScale: 1 }),
}));

type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1];
let backHandlers: BackPressHandler[] = [];
let alertSpy: jest.SpyInstance;
let openUrlSpy: jest.SpyInstance;

beforeEach(() => {
  mockReload.mockClear();
  mockGoBack.mockClear();
  mockInject.mockClear();
  mockStopLoading.mockClear();
  mockMountCount = 0;
  mockWindow = { width: 390, height: 844 };
  backHandlers = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    backHandlers.push(handler);
    return {
      remove: () => {
        backHandlers = backHandlers.filter((h) => h !== handler);
      },
    };
  });
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  // React Native's Jest setup already mocks Linking.openURL; spyOn returns that same mock, whose
  // calls survive restoreAllMocks, so clear it explicitly.
  openUrlSpy.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function renderWatch() {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, ...mockWindow },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <WatchScreen />
    </SafeAreaProvider>,
  );
}

/** onNavigationStateChange receives the navigation object itself, not a synthetic event. */
async function navigationChanged(navigation: Record<string, unknown>) {
  await act(async () => {
    (webView().props.onNavigationStateChange as (n: unknown) => void)(navigation);
  });
}

function webView() {
  return screen.getByTestId('webview');
}

const mockPreventDefault = jest.fn();

async function emit(prop: string, nativeEvent: Record<string, unknown> = {}) {
  await act(async () => {
    (webView().props[prop] as (event: unknown) => void)({
      nativeEvent,
      preventDefault: mockPreventDefault,
    });
  });
}

async function shouldStart(url: string, isTopFrame = true): Promise<boolean> {
  let result = false;
  await act(async () => {
    result = (webView().props.onShouldStartLoadWithRequest as (r: unknown) => boolean)({
      url,
      isTopFrame,
    });
  });
  return result;
}

/** Presses a button of the most recent Alert.alert call. */
async function pressAlertButton(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as AlertButton[] | undefined;
  const button = buttons?.find((b) => b.text === text);
  if (button?.onPress === undefined) {
    throw new Error(`No alert button ${text}`);
  }
  await act(async () => {
    button.onPress?.();
  });
}

async function pressBack(): Promise<boolean> {
  const results: (boolean | undefined)[] = [];
  await act(async () => {
    results.push(backHandlers.at(-1)?.({ type: 'hardwareBackPress', timeStamp: Date.now() }));
  });
  return results[0] === true;
}

describe('external links', () => {
  const external = 'https://shop.example/item?ref=yt#top';

  it('denies the navigation and asks before opening the system browser, naming only the host', async () => {
    await renderWatch();
    expect(await shouldStart(external)).toBe(false);
    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, message] = alertSpy.mock.calls[0] as [string, string];
    expect(title).toBe('Open in your browser?');
    expect(message).toContain('shop.example');
    expect(message).not.toContain('ref=yt');
    expect(openUrlSpy).not.toHaveBeenCalled();
    await pressAlertButton('Open');
    expect(openUrlSpy).toHaveBeenCalledWith(external);
  });

  it('opens nothing when the user cancels', async () => {
    await renderWatch();
    await shouldStart(external);
    await pressAlertButton('Cancel');
    expect(openUrlSpy).not.toHaveBeenCalled();
  });

  it('shows one prompt at a time for redirect chains', async () => {
    await renderWatch();
    await shouldStart('https://a.example/');
    await shouldStart('https://b.example/');
    expect(alertSpy).toHaveBeenCalledTimes(1);
    await pressAlertButton('Cancel');
    await shouldStart('https://c.example/');
    expect(alertSpy).toHaveBeenCalledTimes(2);
  });

  it('never prompts for denied schemes or sub-frames', async () => {
    await renderWatch();
    expect(await shouldStart('intent://watch#Intent;scheme=vnd.youtube;end')).toBe(false);
    expect(await shouldStart('http://insecure.example/')).toBe(false);
    expect(await shouldStart('https://ads.example/frame', false)).toBe(true);
    expect(alertSpy).not.toHaveBeenCalled();
  });
});

describe('new windows', () => {
  it('loads allowed hosts in the same WebView', async () => {
    await renderWatch();
    await emit('onOpenWindow', { targetUrl: 'https://www.youtube.com/watch?v=abc' });
    expect(webView().props.source).toEqual({ uri: 'https://www.youtube.com/watch?v=abc' });
    expect(mockMountCount).toBe(1);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('asks before opening external hosts', async () => {
    await renderWatch();
    await emit('onOpenWindow', { targetUrl: 'https://advertiser.example/landing' });
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
    await pressAlertButton('Open');
    expect(openUrlSpy).toHaveBeenCalledWith('https://advertiser.example/landing');
  });

  it('ignores denied schemes', async () => {
    await renderWatch();
    await emit('onOpenWindow', { targetUrl: 'javascript:alert(1)' });
    expect(alertSpy).not.toHaveBeenCalled();
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
  });

  it('navigates the current YouTube page, also when the same link is opened again (M6.1)', async () => {
    const redirect = 'https://www.youtube.com/redirect?q=https%3A%2F%2Fshop.example%2F';
    await renderWatch();
    await navigationChanged({ url: 'https://m.youtube.com/watch?v=abc', canGoBack: true });
    await emit('onOpenWindow', { targetUrl: redirect });
    await emit('onOpenWindow', { targetUrl: redirect });
    expect(mockInject).toHaveBeenCalledTimes(2);
    expect(mockInject.mock.calls[0]?.[0]).toContain(JSON.stringify(redirect));
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
    expect(mockMountCount).toBe(1);
  });

  it('loads a repeated request as a new WebView when no YouTube page is shown', async () => {
    await renderWatch();
    await navigationChanged({ url: 'https://accounts.google.com/signin', canGoBack: true });
    await emit('onOpenWindow', { targetUrl: 'https://www.youtube.com/watch?v=abc' });
    expect(webView().props.source).toEqual({ uri: 'https://www.youtube.com/watch?v=abc' });
    expect(mockMountCount).toBe(1);
    await emit('onOpenWindow', { targetUrl: 'https://www.youtube.com/watch?v=abc' });
    expect(mockMountCount).toBe(2);
    expect(mockInject).not.toHaveBeenCalled();
  });

  it('refuses Shorts in a new window', async () => {
    await renderWatch();
    await navigationChanged({ url: 'https://m.youtube.com/', canGoBack: false });
    await emit('onOpenWindow', { targetUrl: 'https://m.youtube.com/shorts/abcdefghijk' });
    expect(mockInject).not.toHaveBeenCalled();
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
  });

  it('opens Android new windows in this WebView instead of hidden popups', async () => {
    await renderWatch();
    expect(webView().props.setSupportMultipleWindows).toBe(false);
  });
});

describe('pages loaded despite the policy (Android 250 ms fail-open, M6.3)', () => {
  it('stops an external page and goes back', async () => {
    await renderWatch();
    await navigationChanged({ url: 'https://evil.example/', canGoBack: true });
    expect(mockStopLoading).toHaveBeenCalledTimes(1);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('acts once when several reports name the same page', async () => {
    await renderWatch();
    await navigationChanged({ url: 'https://evil.example/', canGoBack: true });
    await navigationChanged({ url: 'https://evil.example/', canGoBack: true });
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    await navigationChanged({ url: 'https://other.example/', canGoBack: true });
    expect(mockGoBack).toHaveBeenCalledTimes(2);
  });

  it('starts again at the home page when there is no history', async () => {
    await renderWatch();
    await navigationChanged({ url: 'http://insecure.example/', canGoBack: false });
    expect(mockStopLoading).toHaveBeenCalledTimes(1);
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(mockMountCount).toBe(2);
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
  });

  it('leaves allowed pages and non-web documents alone', async () => {
    await renderWatch();
    await navigationChanged({
      url: 'https://m.youtube.com/results?search_query=x',
      canGoBack: true,
    });
    await navigationChanged({ url: 'https://accounts.google.com/v3/signin', canGoBack: true });
    await navigationChanged({ url: 'about:blank', canGoBack: true });
    expect(mockStopLoading).not.toHaveBeenCalled();
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(mockMountCount).toBe(1);
  });
});

describe('back navigation', () => {
  it('leaves hardware back to the system when there is no page history', async () => {
    await renderWatch();
    expect(await pressBack()).toBe(false);
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('goes back in page history with hardware back', async () => {
    await renderWatch();
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/x' });
    expect(await pressBack()).toBe(true);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});

describe('no native browser toolbar (M7.2)', () => {
  it.each([
    ['portrait', { width: 390, height: 844 }],
    ['landscape', { width: 844, height: 390 }],
  ])('shows no Back, Home or Reload control in %s', async (_name, window) => {
    mockWindow = window;
    await renderWatch();
    await emit('onLoad');
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/results?q=x' });
    for (const name of ['Back', 'Home', 'Reload']) {
      expect(screen.queryByRole('button', { name })).not.toBeOnTheScreen();
      expect(screen.queryByText(name)).not.toBeOnTheScreen();
    }
  });

  it('keeps hardware back working without a toolbar', async () => {
    await renderWatch();
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/watch?v=abc' });
    expect(await pressBack()).toBe(true);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the error view recovery: Try again and Go to home page', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onError', { code: -2 });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(mockReload).toHaveBeenCalledTimes(1);
    await emit('onError', { code: -2 });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Go to home page' }));
    });
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
    expect(mockMountCount).toBe(2);
  });

  it('gives each error view button at least 48 dp', async () => {
    await renderWatch();
    await emit('onError', { code: -2 });
    for (const name of ['Try again', 'Go to home page']) {
      const button = screen.getByRole('button', { name });
      expect(StyleSheet.flatten(button.props.style).minHeight).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('areas around the page (M7.2)', () => {
  const edgeColor = () =>
    StyleSheet.flatten(screen.getByTestId('browser-screen').props.style).backgroundColor;

  it('takes the dark website background around a watch page, also in light mode', async () => {
    await renderWatch();
    expect(edgeColor()).toBe('#FFFFFF');
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/watch?v=abc' });
    expect(edgeColor()).toBe('#0F0F0F');
    expect(StyleSheet.flatten(webView().props.style).backgroundColor).toBe('#0F0F0F');
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/results?q=x' });
    expect(edgeColor()).toBe('#FFFFFF');
  });

  it('returns to the light background when the home page is restarted', async () => {
    await renderWatch();
    await navigationChanged({ canGoBack: true, url: 'https://m.youtube.com/watch?v=abc' });
    await emit('onError', { code: -2 });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Go to home page' }));
    });
    expect(edgeColor()).toBe('#FFFFFF');
  });

  // The tab bar below handles the bottom inset in portrait; Watch hides it in landscape.
  it.each([
    ['portrait', { width: 390, height: 844 }, 'off'],
    ['landscape', { width: 844, height: 390 }, 'additive'],
  ])('handles the bottom inset in %s: %s', async (_name, window, bottom) => {
    mockWindow = window;
    await renderWatch();
    expect(screen.getByTestId('browser-screen').props.edges).toEqual({
      top: 'additive',
      right: 'additive',
      bottom,
      left: 'additive',
    });
  });
});
