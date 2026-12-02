import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserScreen } from '@/features/browser/components/BrowserScreen';
import { SiteDataSection } from '@/features/browser/components/SiteDataSection';
import { useBrowserSession } from '@/features/browser/session/browserSession';
import { createSiteDataService, type SiteDataService } from '@/features/browser/session/siteData';

let mockMountCount = 0;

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
      mockMountCount += 1;
    }, []);
    return React.createElement(View, { testID: 'webview', ...props });
  }
  return { WebView };
});

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  mockMountCount = 0;
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function pressAlertButton(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as AlertButton[] | undefined;
  const button = buttons?.find((b) => b.text === text);
  if (button === undefined) {
    throw new Error(`No alert button ${text}`);
  }
  await act(async () => {
    button.onPress?.();
  });
}

describe('site data service', () => {
  it('is unavailable without the native module (iOS, Expo Go)', async () => {
    const service = createSiteDataService(null);
    expect(service.available).toBe(false);
    await expect(service.clearAll()).resolves.toEqual({ ok: false, reason: 'unavailable' });
  });

  it('reports success only after the native call resolves', async () => {
    const clearAllAsync = jest.fn().mockResolvedValue({ cookiesRemoved: true });
    const service = createSiteDataService({ isSupported: () => true, clearAllAsync });
    expect(service.available).toBe(true);
    await expect(service.clearAll()).resolves.toEqual({ ok: true });
    expect(clearAllAsync).toHaveBeenCalledTimes(1);
  });

  it('reports a native failure', async () => {
    const service = createSiteDataService({
      isSupported: () => true,
      clearAllAsync: jest.fn().mockRejectedValue(new Error('ERR')),
    });
    await expect(service.clearAll()).resolves.toEqual({ ok: false, reason: 'failed' });
  });

  it('is unavailable when the WebView cannot delete all browsing data', async () => {
    const clearAllAsync = jest.fn();
    for (const isSupported of [
      () => false,
      () => {
        throw new Error('ERR');
      },
    ]) {
      const service = createSiteDataService({ isSupported, clearAllAsync });
      expect(service.available).toBe(false);
      await expect(service.clearAll()).resolves.toEqual({ ok: false, reason: 'unavailable' });
    }
    expect(clearAllAsync).not.toHaveBeenCalled();
  });

  it('is unavailable in the Jest environment, which has no native module', () => {
    expect(createSiteDataService().available).toBe(false);
  });
});

describe('Website data settings section', () => {
  function fakeService(result: Awaited<ReturnType<SiteDataService['clearAll']>>) {
    return { available: true, clearAll: jest.fn().mockResolvedValue(result) };
  }

  it('explains the limitation instead of offering an incomplete reset', async () => {
    await render(<SiteDataSection service={createSiteDataService(null)} />);
    expect(screen.getByText(/not available here/)).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('clears only after a separate confirmation', async () => {
    const service = fakeService({ ok: true });
    const before = useBrowserSession.getState().resetCount;
    await render(<SiteDataSection service={service} />);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Clear website data and sign out' }));
    });
    expect(alertSpy).toHaveBeenCalledWith(
      'Clear website data?',
      expect.stringContaining('Limits and usage are kept'),
      expect.any(Array),
    );
    await pressAlertButton('Cancel');
    expect(service.clearAll).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Clear website data and sign out' }));
    });
    await pressAlertButton('Clear website data');
    expect(service.clearAll).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Website data cleared/)).toBeOnTheScreen();
    expect(useBrowserSession.getState().resetCount).toBe(before + 1);
  });

  it('reports a failure and does not restart the browser', async () => {
    const service = fakeService({ ok: false, reason: 'failed' });
    const before = useBrowserSession.getState().resetCount;
    await render(<SiteDataSection service={service} />);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Clear website data and sign out' }));
    });
    await pressAlertButton('Clear website data');
    expect(screen.getByText(/could not be cleared/)).toBeOnTheScreen();
    expect(useBrowserSession.getState().resetCount).toBe(before);
  });
});

describe('browser after website data was cleared', () => {
  it('recreates the WebView at the home page', async () => {
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <BrowserScreen />
      </SafeAreaProvider>,
    );
    expect(mockMountCount).toBe(1);
    await act(async () => {
      useBrowserSession.getState().notifySiteDataCleared();
    });
    expect(mockMountCount).toBe(2);
    expect(screen.getByTestId('webview').props.source).toEqual({ uri: 'https://m.youtube.com/' });
  });
});
