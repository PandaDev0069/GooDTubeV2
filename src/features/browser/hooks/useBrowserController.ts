import { useEffect, useReducer, useRef, useState } from 'react';
import { BackHandler, Linking } from 'react-native';
import type { WebView, WebViewProps } from 'react-native-webview';

import {
  useShortsGuard,
  type ShortsGuardStatus,
} from '@/features/filtering/integration/useShortsGuard';

import {
  confirmWithAlert,
  type ConfirmExternalOpen,
  type OpenExternalUrl,
} from '../navigation/externalLinks';
import { PAUSE_MEDIA_SCRIPT } from '../navigation/pauseMediaScript';
import { useBrowserSession } from '../session/browserSession';
import { decideNavigation, HOME_URL, type NavigationDecision } from '../navigation/urlPolicy';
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
  readonly onOpenWindow: Handler<'onOpenWindow'>;
  readonly onLoadProgress: Handler<'onLoadProgress'>;
  readonly onLoad: Handler<'onLoad'>;
  readonly onMessage: Handler<'onMessage'>;
  readonly onError: Handler<'onError'>;
  readonly onHttpError: Handler<'onHttpError'>;
  readonly onNavigationStateChange: Handler<'onNavigationStateChange'>;
  readonly onRenderProcessGone: Handler<'onRenderProcessGone'>;
  readonly onContentProcessDidTerminate: Handler<'onContentProcessDidTerminate'>;
}

export interface WebViewSource {
  readonly uri: string;
}

export interface BrowserController {
  readonly state: BrowserState;
  /** What the WebView instance loads when created; changes only for app-initiated navigation. */
  readonly source: WebViewSource;
  readonly webViewRef: React.RefObject<WebViewInstance | null>;
  readonly handlers: BrowserHandlers;
  /** Shorts filter script for `injectedJavaScriptBeforeContentLoaded` (stable across renders). */
  readonly injectedScript: string;
  readonly shorts: {
    readonly status: ShortsGuardStatus;
    readonly continueHome: () => void;
    readonly retryFilter: () => void;
  };
  readonly goBack: () => void;
  readonly reload: () => void;
  readonly goHome: () => void;
  readonly retry: () => void;
}

export interface BrowserControllerOptions {
  readonly confirmExternalOpen?: ConfirmExternalOpen;
  readonly openExternalUrl?: OpenExternalUrl;
  /**
   * Whether the Watch screen is focused. The WebView stays mounted while another screen is shown;
   * while inactive, hardware back belongs to the navigator and website media is paused.
   */
  readonly active?: boolean;
}

const HOME_SOURCE: WebViewSource = { uri: HOME_URL };

const openWithLinking: OpenExternalUrl = (url) => Linking.openURL(url);

/**
 * Connects the pure browser state to a WebView instance. Native events are reduced to codes,
 * progress and flags here; URLs, titles and descriptions are not stored in state or logged.
 */
export function useBrowserController(options: BrowserControllerOptions = {}): BrowserController {
  const confirmExternalOpen = options.confirmExternalOpen ?? confirmWithAlert;
  const openExternalUrl = options.openExternalUrl ?? openWithLinking;
  const active = options.active ?? true;

  const [state, dispatch] = useReducer(browserReducer, initialBrowserState);
  const [source, setSource] = useState<WebViewSource>(HOME_SOURCE);
  const webViewRef = useRef<WebViewInstance | null>(null);
  const externalPromptOpen = useRef(false);

  // Android hardware back while Watch is focused: page history first, then the navigator and
  // system default (leave the app). Registered on focus so it runs before the navigator's handler.
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!state.canGoBack) {
        return false;
      }
      webViewRef.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, [active, state.canGoBack]);

  // Leaving Watch keeps the page but stops its media (best effort; see PAUSE_MEDIA_SCRIPT).
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active) {
      webViewRef.current?.injectJavaScript(PAUSE_MEDIA_SCRIPT);
    }
    wasActive.current = active;
  }, [active]);

  // Recreates the WebView at the home page. Setting `source` to an equal URL would be ignored
  // (iOS compares with the previous source, Android with the current URL). Cookies and website
  // storage are shared by WebView instances and are not affected.
  const goHome = () => {
    setSource(HOME_SOURCE);
    dispatch({ type: 'remount' });
  };

  // After website data is cleared, the open page still has its old in-memory state: start again.
  const resetCount = useBrowserSession((session) => session.resetCount);
  const handledResets = useRef(resetCount);
  useEffect(() => {
    if (resetCount !== handledResets.current) {
      handledResets.current = resetCount;
      setSource(HOME_SOURCE);
      dispatch({ type: 'remount' });
    }
  }, [resetCount]);

  const shorts = useShortsGuard({
    injectJavaScript: (script) => webViewRef.current?.injectJavaScript(script),
    stopLoading: () => webViewRef.current?.stopLoading(),
    goBack: () => webViewRef.current?.goBack(),
    goHome,
  });

  const offerExternal = (url: string, host: string) => {
    if (externalPromptOpen.current) {
      return; // One prompt at a time; redirect chains must not stack dialogs.
    }
    externalPromptOpen.current = true;
    void confirmExternalOpen(host)
      .then(async (confirmed) => {
        if (confirmed) {
          await openExternalUrl(url);
        }
      })
      .catch(() => {
        console.warn('External link could not be opened.');
      })
      .finally(() => {
        externalPromptOpen.current = false;
      });
  };

  const applyExternal = (decision: NavigationDecision, url: string) => {
    if (decision.action === 'external') {
      offerExternal(url, decision.host);
    }
  };

  const handlers: BrowserHandlers = {
    // Must stay synchronous and cheap: Android allows the load if no answer arrives in 250 ms.
    // External prompts are scheduled, never awaited here.
    onShouldStartLoadWithRequest: (request) => {
      const isTopFrame = request.isTopFrame !== false;
      const decision = decideNavigation(request.url, isTopFrame);
      if (isTopFrame) {
        applyExternal(decision, request.url);
        if (decision.action === 'allow' && shorts.vetoNavigation(request.url)) {
          return false;
        }
      }
      return decision.action === 'allow';
    },
    // New windows (target=_blank, window.open). Without this handler Android hands the URL to a
    // client-less WebView, which lets the system open it without any app check.
    onOpenWindow: (event) => {
      const url = event.nativeEvent.targetUrl;
      const decision = decideNavigation(url, true);
      if (decision.action === 'allow') {
        if (!shorts.vetoNavigation(url)) {
          setSource({ uri: url });
        }
      } else {
        applyExternal(decision, url);
      }
    },
    onLoadProgress: (event) => dispatch({ type: 'progress', value: event.nativeEvent.progress }),
    onLoad: (event) => {
      dispatch({ type: 'loadFinished' });
      shorts.onPageLoaded(event.nativeEvent.url);
    },
    onMessage: (event) => shorts.onMessage(event.nativeEvent.data, event.nativeEvent.url),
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
    // Reported for load start, same-document history changes and load end on both platforms;
    // the Shorts guard checks every reported URL (layer 3, independent of the veto above).
    onNavigationStateChange: (navigation) => {
      dispatch({ type: 'navigationChanged', canGoBack: navigation.canGoBack });
      shorts.onNavigation(navigation.url, navigation.canGoBack);
    },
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

  const reload = () => {
    if (state.error === null) {
      webViewRef.current?.reload();
    } else {
      retry();
    }
  };

  const goBack = () => {
    if (state.canGoBack) {
      webViewRef.current?.goBack();
    }
  };

  return {
    state,
    source,
    webViewRef,
    handlers,
    injectedScript: shorts.injectedScript,
    shorts: {
      status: shorts.status,
      continueHome: shorts.continueHome,
      retryFilter: shorts.retryFilter,
    },
    goBack,
    reload,
    goHome,
    retry,
  };
}
