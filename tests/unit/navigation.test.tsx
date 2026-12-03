import path from 'node:path';

import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';

import { PAUSE_MEDIA_SCRIPT } from '@/features/browser/navigation/pauseMediaScript';

/**
 * Absolute app directory from this file's location. A relative path would be resolved against
 * `process.cwd()`, whose drive-letter case on Windows can differ from Jest's module paths and load a
 * second copy of React.
 */
const APP_DIR = path.resolve(__dirname, '../../src/app');

const mockInject = jest.fn();
let mockMountCount = 0;
let mockUnmountCount = 0;

// The native WebView cannot run under Jest; this stand-in counts mounts so tests can prove the
// browser (and with it the page and sign-in session) survives navigation between native screens.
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
      mockMountCount += 1;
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

// Real SQLite (node:sqlite) instead of expo-sqlite, which needs a device.
jest.mock('@/features/wellbeing/state/productionDeps', () => ({
  createProductionDeps: () => require('../support/wellbeingDeps').createTestDeps(),
}));

type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1];
let backHandlers: BackPressHandler[] = [];

beforeEach(() => {
  mockInject.mockClear();
  mockMountCount = 0;
  mockUnmountCount = 0;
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
});

afterEach(() => {
  jest.restoreAllMocks();
});

/** Tab bar items are buttons labelled "Usage, tab, 2 of 3" by the JS tab bar. */
function tab(name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${name}, tab, [1-3] of 3$`) });
}

async function pressTab(name: string) {
  await act(async () => {
    fireEvent.press(tab(name));
  });
}

/** Edges of the nearest safe-area view around an element, or `null` if there is none. */
function safeAreaEdgesAround(element: ReturnType<typeof screen.getByText>): unknown {
  for (let node = element.parent; node !== null; node = node.parent) {
    if (node.props.edges !== undefined) {
      return node.props.edges;
    }
  }
  return null;
}

describe('primary navigation (M4.3)', () => {
  it('opens on Watch with Watch, Usage and Settings tabs', async () => {
    const router = await renderRouter(APP_DIR);
    expect(router.getPathname()).toBe('/');
    expect(screen.getByTestId('webview')).toBeOnTheScreen();
    for (const name of ['Watch', 'Usage', 'Settings']) {
      expect(tab(name)).toBeOnTheScreen();
    }
  });

  it('keeps one WebView instance while switching tabs', async () => {
    const router = await renderRouter(APP_DIR);
    const source = screen.getByTestId('webview').props.source;
    await pressTab('Usage');
    expect(router.getPathname()).toBe('/usage');
    expect(await screen.findByRole('header', { name: 'Last 7 days' })).toBeOnTheScreen();
    await pressTab('Settings');
    expect(router.getPathname()).toBe('/settings');
    expect(await screen.findByRole('header', { name: 'Blocked times' })).toBeOnTheScreen();
    await pressTab('Watch');
    expect(router.getPathname()).toBe('/');
    expect(mockMountCount).toBe(1);
    expect(mockUnmountCount).toBe(0);
    expect(screen.getByTestId('webview', { includeHiddenElements: true }).props.source).toBe(
      source,
    );
  });

  it('pauses website media when Watch loses focus, without reloading', async () => {
    await renderRouter(APP_DIR);
    expect(mockInject).not.toHaveBeenCalledWith(PAUSE_MEDIA_SCRIPT);
    await pressTab('Usage');
    expect(mockInject).toHaveBeenCalledWith(PAUSE_MEDIA_SCRIPT);
    expect(mockMountCount).toBe(1);
  });

  it('keeps the WebView mounted under the schedule editor', async () => {
    const router = await renderRouter(APP_DIR);
    await pressTab('Settings');
    await act(async () => {
      fireEvent.press(await screen.findByRole('button', { name: 'Add blocked time' }));
    });
    expect(router.getPathname()).toBe('/schedule-editor');
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    });
    expect(router.getPathname()).toBe('/settings');
    expect(mockMountCount).toBe(1);
    expect(mockUnmountCount).toBe(0);
  });

  // The header above each screen handles the top inset. Usage and Settings leave the bottom to the
  // tab bar while it is shown; in landscape the tab bar is hidden and the cutout is at a side.
  const SIDES = { top: 'off', right: 'additive', bottom: 'off', left: 'additive' };
  const SIDES_AND_BOTTOM = { top: 'off', right: 'additive', bottom: 'additive', left: 'additive' };
  const USAGE_TEXT =
    'Time counts while the Watch screen is open and GooDTube is in the foreground.';
  const EDITOR_TEXT = 'The period repeats every week on the days it starts.';

  it('keeps Usage, Settings and the schedule editor clear of the insets in portrait', async () => {
    await renderRouter(APP_DIR);
    await pressTab('Usage');
    expect(safeAreaEdgesAround(await screen.findByText(USAGE_TEXT))).toEqual(SIDES);
    await pressTab('Settings');
    expect(safeAreaEdgesAround(await screen.findByText('Limit daily use'))).toEqual(SIDES);
    await act(async () => {
      fireEvent.press(await screen.findByRole('button', { name: 'Add blocked time' }));
    });
    expect(safeAreaEdgesAround(await screen.findByText(EDITOR_TEXT))).toEqual(SIDES_AND_BOTTOM);
  });

  it.each([
    ['/usage', USAGE_TEXT],
    ['/settings', 'Limit daily use'],
    ['/schedule-editor', EDITOR_TEXT],
  ])('keeps %s clear of the side and bottom insets in landscape', async (url, text) => {
    mockWindow = { width: 844, height: 390 };
    await renderRouter(APP_DIR, { initialUrl: url });
    expect(safeAreaEdgesAround(await screen.findByText(text))).toEqual(SIDES_AND_BOTTOM);
  });

  it.each([
    ['a missing period', '/schedule-editor?id=999999', 'Close'],
    ['a new period', '/schedule-editor', 'Cancel'],
  ])(
    'leaves the editor for Settings when an app link opened it with %s',
    async (_name, url, action) => {
      const router = await renderRouter(APP_DIR, { initialUrl: url });
      await act(async () => {
        fireEvent.press(await screen.findByRole('button', { name: action }));
      });
      expect(router.getPathname()).toBe('/settings');
    },
  );

  it('leaves hardware back to the navigator while Watch is not focused', async () => {
    await renderRouter(APP_DIR);
    const watchHandlers = backHandlers.length;
    expect(watchHandlers).toBeGreaterThan(0);
    await pressTab('Usage');
    // The browser's handler is removed on blur; only navigator handlers remain.
    expect(backHandlers.length).toBe(watchHandlers - 1);
    await pressTab('Watch');
    expect(backHandlers.length).toBe(watchHandlers);
  });
});
