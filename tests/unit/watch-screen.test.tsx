import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen as WatchScreen } from '@/features/browser/components/BrowserScreen';

const mockReload = jest.fn();
const mockInject = jest.fn();
let mockMountCount = 0;

// The native WebView cannot run under Jest; this stand-in exposes the props the screen passes.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  function WebView({ ref, ...props }: { ref?: unknown } & Record<string, unknown>) {
    React.useImperativeHandle(ref, () => ({
      reload: mockReload,
      injectJavaScript: mockInject,
      stopLoading: jest.fn(),
    }));
    React.useEffect(() => {
      mockMountCount += 1;
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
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

function webView() {
  // Included while hidden from screen readers (under the error view).
  return screen.getByTestId('webview', { includeHiddenElements: true });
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

beforeEach(() => {
  mockReload.mockClear();
  mockPreventDefault.mockClear();
  mockMountCount = 0;
});

describe('WatchScreen browser', () => {
  it('loads the official mobile website and routes every origin through the app policy', async () => {
    await renderWatch();
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
    expect(webView().props.originWhitelist).toEqual(['*']);
    expect(webView().props.userAgent).toBeUndefined();
    expect(webView().props.injectedJavaScript).toBeUndefined();
  });

  it('uses browser-like media settings without picture-in-picture', async () => {
    await renderWatch();
    expect(webView().props).toMatchObject({
      allowsInlineMediaPlayback: true,
      allowsFullscreenVideo: true,
      mediaPlaybackRequiresUserAction: true,
      allowsPictureInPictureMediaPlayback: false,
      allowsAirPlayForMediaPlayback: false,
    });
  });

  it('applies the navigation policy synchronously', async () => {
    await renderWatch();
    const decide = webView().props.onShouldStartLoadWithRequest as (r: unknown) => boolean;
    expect(decide({ url: 'https://m.youtube.com/watch?v=x', isTopFrame: true })).toBe(true);
    expect(decide({ url: 'https://evil.example/', isTopFrame: true })).toBe(false);
    // Android omits isTopFrame: treated as top frame.
    expect(decide({ url: 'intent://x#Intent;end' })).toBe(false);
    expect(decide({ url: 'https://ads.example/frame', isTopFrame: false })).toBe(true);
  });

  it('shows the first-load indicator until the page loads', async () => {
    await renderWatch();
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
    await emit('onLoad');
    expect(screen.queryByLabelText('Loading')).not.toBeOnTheScreen();
  });

  it('shows a progress bar for later loads', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onLoadProgress', { progress: 0.4 });
    expect(screen.getByRole('progressbar')).toBeOnTheScreen();
    await emit('onLoadProgress', { progress: 1 });
    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
  });

  it('recreates the WebView when the first load fails and the user retries', async () => {
    await renderWatch();
    expect(webView().props.importantForAccessibility).toBe('auto');
    await emit('onError', { code: -2, description: 'net::ERR_INTERNET_DISCONNECTED' });
    expect(screen.getByRole('header', { name: "Can't connect" })).toBeOnTheScreen();
    // The library's own error view stays off, and the failed page is hidden from screen readers.
    expect(mockPreventDefault).toHaveBeenCalledTimes(1);
    expect(webView().props.importantForAccessibility).toBe('no-hide-descendants');
    expect(webView().props.accessibilityElementsHidden).toBe(true);
    expect(mockMountCount).toBe(1);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(screen.queryByRole('header', { name: "Can't connect" })).not.toBeOnTheScreen();
    expect(mockMountCount).toBe(2);
    expect(mockReload).not.toHaveBeenCalled();
  });

  it('reloads in place when a later load fails', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onError', { code: -1009, domain: 'NSURLErrorDomain' });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(mockReload).toHaveBeenCalledTimes(1);
    expect(mockMountCount).toBe(1);
  });

  it('goes back to a fresh home page from the error view', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onHttpError', { statusCode: 503, description: 'x' });
    expect(screen.getByText(/HTTP 503/)).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Go to home page' }));
    });
    expect(mockMountCount).toBe(2);
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
  });

  it('ignores cancelled navigations and website 4xx pages', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onError', { code: -999, domain: 'NSURLErrorDomain' });
    await emit('onError', { code: 102, domain: 'WebKitErrorDomain' });
    await emit('onHttpError', { statusCode: 404, description: 'x' });
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
    // Ignored failures must not bring up the library's own error view either.
    expect(mockPreventDefault).toHaveBeenCalledTimes(2);
    expect(webView().props.accessibilityElementsHidden).toBe(false);
  });

  it('offers recovery after the renderer process ends', async () => {
    await renderWatch();
    await emit('onLoad');
    await emit('onRenderProcessGone', { didCrash: true });
    expect(screen.getByRole('header', { name: 'The page stopped unexpectedly' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(mockMountCount).toBe(2);
  });
});
