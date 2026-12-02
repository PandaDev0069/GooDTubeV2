import type { BrowserError } from './loadErrors';

/**
 * Pure state for the embedded browser. Holds no URL or title: the UI never needs them and they
 * must not reach logs.
 */
export interface BrowserState {
  /** Changes only when the WebView must be recreated (renderer crash, failed first load, home). */
  readonly generation: number;
  /** True once a main-frame page of the current WebView instance finished loading without error. */
  readonly hasLoadedOnce: boolean;
  /** Main-frame load progress, 0 to 1. */
  readonly progress: number;
  readonly canGoBack: boolean;
  readonly error: BrowserError | null;
}

export type RetryStrategy = 'reload' | 'remount';

export type BrowserEvent =
  | { readonly type: 'progress'; readonly value: number }
  | { readonly type: 'loadFinished' }
  | { readonly type: 'navigationChanged'; readonly canGoBack: boolean }
  | { readonly type: 'failed'; readonly error: BrowserError }
  | { readonly type: 'retry'; readonly strategy: RetryStrategy }
  | { readonly type: 'remount' };

export const initialBrowserState: BrowserState = {
  generation: 0,
  hasLoadedOnce: false,
  progress: 0,
  canGoBack: false,
  error: null,
};

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function browserReducer(state: BrowserState, event: BrowserEvent): BrowserState {
  switch (event.type) {
    case 'progress':
      return { ...state, progress: clampProgress(event.value) };
    case 'loadFinished':
      // Android also reports "finished" for its own error page; that must not count as a load.
      return state.error === null
        ? { ...state, hasLoadedOnce: true, progress: 1 }
        : { ...state, progress: 1 };
    case 'navigationChanged':
      return state.canGoBack === event.canGoBack ? state : { ...state, canGoBack: event.canGoBack };
    case 'failed':
      return { ...state, error: event.error, progress: 1 };
    case 'retry':
      return event.strategy === 'remount' ? remount(state) : { ...state, error: null, progress: 0 };
    case 'remount':
      return remount(state);
  }
}

function remount(state: BrowserState): BrowserState {
  return { ...initialBrowserState, generation: state.generation + 1 };
}

/**
 * A reload is enough when a page already loaded in this WebView. Before the first successful load
 * (for example offline at launch) or after the renderer process died, the instance is recreated.
 */
export function retryStrategy(state: BrowserState): RetryStrategy {
  if (!state.hasLoadedOnce || state.error?.kind === 'renderer') {
    return 'remount';
  }
  return 'reload';
}

/** Whether the thin progress bar is visible (after the first load; before it, the overlay shows). */
export function isProgressVisible(state: BrowserState): boolean {
  return state.error === null && state.hasLoadedOnce && state.progress < 1;
}

/** Whether the full-screen first-load indicator is visible. */
export function isInitialLoadVisible(state: BrowserState): boolean {
  return state.error === null && !state.hasLoadedOnce;
}
