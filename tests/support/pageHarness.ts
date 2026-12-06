import { JSDOM } from 'jsdom';

import { buildFilterScript } from '@/features/filtering/script/buildFilterScript';

export interface PageMessage {
  readonly type: string;
  readonly [key: string]: unknown;
}

export interface Page {
  readonly dom: JSDOM;
  readonly window: JSDOM['window'] & Record<string, unknown>;
  readonly document: Document;
  readonly messages: PageMessage[];
  /** Evaluates the exact injected script text in the page. */
  readonly inject: () => void;
  /** Lets the MutationObserver and the animation-frame batch run. */
  readonly settle: () => Promise<void>;
  readonly byTest: (id: string) => HTMLElement;
  readonly isHidden: (el: Element) => boolean;
  readonly close: () => void;
}

export interface PageOptions {
  /** Expose `window.ReactNativeWebView` (true by default). */
  readonly bridge?: boolean;
  readonly head?: string;
  /** Build the script as on iOS, with the Open App rule (ADR-052). */
  readonly hideOpenAppButton?: boolean;
}

/**
 * A page at `url` with `body` markup, as the WebView would show it. Scripts run only through
 * `inject()`. Media `pause()` is recorded because jsdom does not implement media playback.
 */
export function loadPage(url: string, body: string, options: PageOptions = {}): Page {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><head>${options.head ?? ''}</head><body>${body}</body></html>`,
    { url, runScripts: 'outside-only', pretendToBeVisual: true },
  );
  const window = dom.window as JSDOM['window'] & Record<string, unknown>;
  const messages: PageMessage[] = [];
  if (options.bridge !== false) {
    window.ReactNativeWebView = {
      postMessage: (data: string) => messages.push(JSON.parse(data) as PageMessage),
    };
  }
  window.HTMLMediaElement.prototype.pause = function pause(this: HTMLMediaElement) {
    this.setAttribute('data-test-paused', 'true');
  };
  const script = buildFilterScript(undefined, {
    hideOpenAppButton: options.hideOpenAppButton === true,
  });
  return {
    dom,
    window,
    document: window.document,
    messages,
    inject: () => {
      window.eval(script);
    },
    settle: async () => {
      // Microtask (MutationObserver) then one animation frame (~16 ms with pretendToBeVisual).
      await new Promise((resolve) => setTimeout(resolve, 60));
    },
    byTest: (id) => {
      const el = window.document.querySelector<HTMLElement>(`[data-test="${id}"]`);
      if (el === null) {
        throw new Error(`No element ${id}`);
      }
      return el;
    },
    isHidden: (el) => el.hasAttribute('data-goodtube-shorts'),
    close: () => {
      // Stop the script's observer and timers first, as navigating away would.
      const api = window.__goodtubeShortsFilter as { dispose?: () => void } | undefined;
      api?.dispose?.();
      window.close();
    },
  };
}
