import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen } from '@/features/browser/components/BrowserScreen';
import { MEDIA_HOLD_SCRIPT } from '@/features/browser/navigation/mediaHoldScript';
import { PAUSE_MEDIA_SCRIPT } from '@/features/browser/navigation/pauseMediaScript';

let mockMounts = 0;
const mockInject = jest.fn();

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  function WebView({ ref, ...props }: { ref?: unknown } & Record<string, unknown>) {
    React.useImperativeHandle(ref, () => ({
      reload: jest.fn(),
      goBack: jest.fn(),
      injectJavaScript: mockInject,
      stopLoading: jest.fn(),
    }));
    React.useEffect(() => {
      mockMounts += 1;
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
});

beforeEach(() => {
  mockMounts = 0;
  mockInject.mockClear();
});

function screenWith(suspended: boolean) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <BrowserScreen suspended={suspended} />
    </SafeAreaProvider>
  );
}

// A kept page is hidden from accessibility by its cover, so queries include hidden elements.
function webView() {
  return screen.getByTestId('webview', { includeHiddenElements: true });
}

async function navigated(url: string) {
  await act(async () => {
    (webView().props.onNavigationStateChange as (n: unknown) => void)({ url, canGoBack: true });
  });
}

describe('browser suspension (M5.3, M6.1, M6.3)', () => {
  it('removes a YouTube page and reopens it with media held until the user touches it', async () => {
    const view = await render(screenWith(false));
    await navigated('https://m.youtube.com/watch?v=abcdefghijk');
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).not.toContain(MEDIA_HOLD_SCRIPT);
    await view.rerender(screenWith(true));
    expect(screen.queryByTestId('webview', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('browser-suspended')).toBeOnTheScreen();

    await view.rerender(screenWith(false));
    expect(mockMounts).toBe(2);
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/watch?v=abcdefghijk' });
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).toContain(MEDIA_HOLD_SCRIPT);
  });

  it('drops the hold for a WebView the user starts again at the home page', async () => {
    const view = await render(screenWith(false));
    await view.rerender(screenWith(true));
    await view.rerender(screenWith(false));
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).toContain(MEDIA_HOLD_SCRIPT);
    // With no native toolbar (M7.2), the home page is restarted from the error view.
    await act(async () => {
      (webView().props.onError as (event: unknown) => void)({
        nativeEvent: { code: -2 },
        preventDefault: () => undefined,
      });
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Go to home page' }));
    });
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).not.toContain(MEDIA_HOLD_SCRIPT);
  });

  it('keeps a sign-in page open behind a cover, and does not reload it on return', async () => {
    const view = await render(screenWith(false));
    await navigated('https://accounts.google.com/v3/signin/challenge');
    await view.rerender(screenWith(true));
    expect(webView()).toBeOnTheScreen();
    expect(screen.getByTestId('browser-suspended-cover')).toBeOnTheScreen();
    // No script is sent to the sign-in page (it plays no media).
    expect(mockInject).not.toHaveBeenCalledWith(PAUSE_MEDIA_SCRIPT);

    await view.rerender(screenWith(false));
    expect(screen.queryByTestId('browser-suspended-cover')).not.toBeOnTheScreen();
    expect(mockMounts).toBe(1);
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).not.toContain(MEDIA_HOLD_SCRIPT);
  });

  it('removes a kept sign-in page that moved on to YouTube during the suspension', async () => {
    const view = await render(screenWith(false));
    await navigated('https://m.youtube.com/feed/subscriptions');
    await navigated('https://accounts.google.com/v3/signin/challenge');
    await view.rerender(screenWith(true));
    await navigated('https://m.youtube.com/');
    expect(screen.queryByTestId('webview', { includeHiddenElements: true })).toBeNull();

    await view.rerender(screenWith(false));
    expect(mockMounts).toBe(2);
    expect(webView().props.source).toEqual({ uri: 'https://m.youtube.com/' });
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).toContain(MEDIA_HOLD_SCRIPT);
  });
});
