import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen } from '@/features/browser/components/BrowserScreen';
import { MEDIA_HOLD_SCRIPT } from '@/features/browser/navigation/mediaHoldScript';

let mockMounts = 0;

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
      mockMounts += 1;
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
});

beforeEach(() => {
  mockMounts = 0;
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

function webView() {
  return screen.getByTestId('webview');
}

async function navigated(url: string) {
  await act(async () => {
    (webView().props.onNavigationStateChange as (n: unknown) => void)({ url, canGoBack: true });
  });
}

describe('browser suspension (M5.3, M6.1)', () => {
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

  it('drops the hold for a WebView the user starts again from Home', async () => {
    const view = await render(screenWith(false));
    await view.rerender(screenWith(true));
    await view.rerender(screenWith(false));
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).toContain(MEDIA_HOLD_SCRIPT);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Home' }));
    });
    expect(webView().props.injectedJavaScriptBeforeContentLoaded).not.toContain(MEDIA_HOLD_SCRIPT);
  });
});
