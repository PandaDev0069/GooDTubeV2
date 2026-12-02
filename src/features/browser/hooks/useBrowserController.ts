import { useReducer, useRef } from 'react';
import type { WebView, WebViewProps } from 'react-native-webview';

import { decideNavigation } from '../navigation/urlPolicy';
import {
  browserReducer,
  initialBrowserState,
  retryStrategy,
  type BrowserState,
} from '../state/browserState';
import { classifyLoadError, isBlockingHttpStatus } from '../state/loadErrors';

/**
 * react-native-webview 14.0.1 declares `class WebView<P = undefined>` with props `WebViewProps & P`,
 * which is `never` for the default. `object` restores the intended props type.
 */
export type WebViewInstance = WebView<object>;

type Handler<K extends keyof WebViewProps> = NonNullable<WebViewProps[K]>;

export interface BrowserHandlers {
  readonly onShouldStartLoadWithRequest: Handler<'onShouldStartLoadWithRequest'>;
  readonly onLoadProgress: Handler<'onLoadProgress'>;
  readonly onLoad: Handler<'onLoad'>;
  readonly onError: Handler<'onError'>;
  readonly onHttpError: Handler<'onHttpError'>;
  readonly onNavigationStateChange: Handler<'onNavigationStateChange'>;
  readonly onRenderProcessGone: Handler<'onRenderProcessGone'>;
  readonly onContentProcessDidTerminate: Handler<'onContentProcessDidTerminate'>;
}

export interface BrowserController {
  readonly state: BrowserState;
  readonly webViewRef: React.RefObject<WebViewInstance | null>;
  readonly handlers: BrowserHandlers;
  readonly retry: () => void;
  readonly goHome: () => void;
}

/**
 * Connects the pure browser state to a WebView instance. Native events are reduced to codes,
 * progress and flags here; URLs, titles and descriptions are dropped and never stored or logged.
 */
export function useBrowserController(): BrowserController {
  const [state, dispatch] = useReducer(browserReducer, initialBrowserState);
  const webViewRef = useRef<WebViewInstance | null>(null);

  const handlers: BrowserHandlers = {
    // Must stay synchronous and cheap: Android allows the load if no answer arrives in 250 ms.
    onShouldStartLoadWithRequest: (request) =>
      decideNavigation(request.url, request.isTopFrame !== false).action === 'allow',
    onLoadProgress: (event) => dispatch({ type: 'progress', value: event.nativeEvent.progress }),
    onLoad: () => dispatch({ type: 'loadFinished' }),
    onError: (event) => {
      const { code, domain } = event.nativeEvent;
      const kind = classifyLoadError({ code, domain });
      if (kind !== 'ignore') {
        dispatch({ type: 'failed', error: { kind } });
      }
    },
    onHttpError: (event) => {
      const status = event.nativeEvent.statusCode;
      if (isBlockingHttpStatus(status)) {
        dispatch({ type: 'failed', error: { kind: 'http', status } });
      }
    },
    onNavigationStateChange: (navigation) =>
      dispatch({ type: 'navigationChanged', canGoBack: navigation.canGoBack }),
    onRenderProcessGone: () => dispatch({ type: 'failed', error: { kind: 'renderer' } }),
    onContentProcessDidTerminate: () => dispatch({ type: 'failed', error: { kind: 'renderer' } }),
  };

  const retry = () => {
    const strategy = retryStrategy(state);
    dispatch({ type: 'retry', strategy });
    if (strategy === 'reload') {
      webViewRef.current?.reload();
    }
  };

  const goHome = () => dispatch({ type: 'remount' });

  return { state, webViewRef, handlers, retry, goHome };
}
