import {
  browserReducer,
  initialBrowserState,
  isInitialLoadVisible,
  isProgressVisible,
  retryStrategy,
  type BrowserEvent,
  type BrowserState,
} from '@/features/browser/state/browserState';

function run(events: readonly BrowserEvent[], from: BrowserState = initialBrowserState) {
  return events.reduce(browserReducer, from);
}

const loaded = run([{ type: 'progress', value: 0.5 }, { type: 'loadFinished' }]);

describe('browserReducer', () => {
  it('shows the first-load overlay until the first page finishes', () => {
    expect(isInitialLoadVisible(initialBrowserState)).toBe(true);
    expect(isProgressVisible(initialBrowserState)).toBe(false);
    expect(isInitialLoadVisible(loaded)).toBe(false);
    expect(loaded).toMatchObject({ hasLoadedOnce: true, progress: 1 });
  });

  it('shows the progress bar for later loads only while progress < 1', () => {
    const next = browserReducer(loaded, { type: 'progress', value: 0.3 });
    expect(isProgressVisible(next)).toBe(true);
    expect(isProgressVisible(browserReducer(next, { type: 'progress', value: 1 }))).toBe(false);
  });

  it.each([
    [-1, 0],
    [2, 1],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
  ])('clamps progress %p to %p', (value, expected) => {
    expect(browserReducer(loaded, { type: 'progress', value }).progress).toBe(expected);
  });

  it('does not count the Android error page "finish" as a successful first load', () => {
    const state = run([{ type: 'failed', error: { kind: 'network' } }, { type: 'loadFinished' }]);
    expect(state.hasLoadedOnce).toBe(false);
    expect(state.error).toEqual({ kind: 'network' });
    expect(isInitialLoadVisible(state)).toBe(false);
    expect(isProgressVisible(state)).toBe(false);
  });

  it('tracks canGoBack and keeps the same object when unchanged', () => {
    const back = browserReducer(loaded, { type: 'navigationChanged', canGoBack: true });
    expect(back.canGoBack).toBe(true);
    expect(browserReducer(back, { type: 'navigationChanged', canGoBack: true })).toBe(back);
  });

  it('reload retry clears the error and keeps the WebView instance', () => {
    const failed = browserReducer(loaded, { type: 'failed', error: { kind: 'timeout' } });
    const retried = browserReducer(failed, { type: 'retry', strategy: 'reload' });
    expect(retried).toMatchObject({ error: null, progress: 0, generation: 0, hasLoadedOnce: true });
  });

  it('remount retry recreates the WebView with fresh state', () => {
    const failed = browserReducer(
      { ...loaded, canGoBack: true },
      { type: 'failed', error: { kind: 'renderer' } },
    );
    expect(browserReducer(failed, { type: 'retry', strategy: 'remount' })).toEqual({
      ...initialBrowserState,
      generation: 1,
    });
    expect(browserReducer(failed, { type: 'remount' }).generation).toBe(1);
  });
});

describe('retryStrategy', () => {
  it('remounts when nothing has loaded yet (for example offline at launch)', () => {
    const state = browserReducer(initialBrowserState, {
      type: 'failed',
      error: { kind: 'network' },
    });
    expect(retryStrategy(state)).toBe('remount');
  });

  it('remounts after the renderer process ended', () => {
    expect(
      retryStrategy(browserReducer(loaded, { type: 'failed', error: { kind: 'renderer' } })),
    ).toBe('remount');
  });

  it('reloads after a later network failure', () => {
    expect(
      retryStrategy(browserReducer(loaded, { type: 'failed', error: { kind: 'network' } })),
    ).toBe('reload');
  });
});
