import { useEffect, useReducer, useRef, useState } from 'react';
import { BackHandler, Linking } from 'react-native';
import type { WebView, WebViewProps } from 'react-native-webview';

import { classifyShortsUrl, isFilterablePage } from '@/features/filtering/shorts/shortsUrl';
import {
  useShortsGuard,
  type ShortsGuardStatus,
} from '@/features/filtering/integration/useShortsGuard';
import { devLog } from '@/shared/logging/devLog';

import {
  confirmWithAlert,
  type ConfirmExternalOpen,
  type OpenExternalUrl,
} from '../navigation/externalLinks';
import { MEDIA_HOLD_SCRIPT } from '../navigation/mediaHoldScript';
import { buildNavigateScript } from '../navigation/navigateScript';
import { pageTone, type PageTone } from '../navigation/pageTone';
import { PAUSE_MEDIA_SCRIPT } from '../navigation/pauseMediaScript';
import { useBrowserSession } from '../session/browserSession';
import {
  decideNavigation,
  HOME_URL,
  isUnauthorizedPage,
  pageArea,
  type AllowedArea,
  type NavigationDecision,
} from '../navigation/urlPolicy';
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

/**
 * The browser while the app is in the background (and until access is confirmed after its return):
 * - `none`: not suspended;
 * - `removed`: the WebView is removed, so no page media can play; a new one opens on return;
 * - `kept`: a sign-in page stays open, hidden behind a cover, so a sign-in that needs another app
 *   (an authenticator, a message with a code) can continue. Sign-in pages play no media.
 */
export type BrowserSuspension = 'none' | 'kept' | 'removed';

export interface BrowserController {
  readonly state: BrowserState;
  /** What the WebView instance loads when created; changes only for app-initiated navigation. */
  readonly source: WebViewSource;
  readonly webViewRef: React.RefObject<WebViewInstance | null>;
  readonly handlers: BrowserHandlers;
  /**
   * Document-start script for `injectedJavaScriptBeforeContentLoaded`: the Shorts filter, plus the
   * media hold for a WebView recreated after the background. It changes only with a new WebView.
   */
  readonly injectedScript: string;
  readonly suspension: BrowserSuspension;
  readonly shorts: {
    readonly status: ShortsGuardStatus;
    readonly continueHome: () => void;
    readonly retryFilter: () => void;
  };
  /**
   * Background tone of the page last reported, for the native areas around the WebView (M7.2).
   * Derived from the URL only; `system` until a page reports.
   */
  readonly pageTone: PageTone;
  /** Recreates the WebView at the home page (error view, Shorts recovery). */
  readonly goHome: () => void;
  /** Retries a failed load: reload in place, or a new WebView (error view). */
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
  /**
   * The app is in the background, or access is being confirmed after its return: the screen
   * removes the WebView so no page media can keep playing (M5.3), except a sign-in page, which is
   * kept and covered (see `BrowserSuspension`). On return a new WebView opens the last allowed page
   * and holds its media until the user touches the page (M6.1).
   */
  readonly suspended?: boolean;
}

const HOME_SOURCE: WebViewSource = { uri: HOME_URL };

/** Navigation reports for a page already being left are ignored for this long. */
export const DUPLICATE_REPORT_MS = 3_000;

const openWithLinking: OpenExternalUrl = (url) => Linking.openURL(url);

/**
 * The page to reopen after a suspension: an approved YouTube content page that is not a Shorts
 * route. Sign-in pages and anything else keep the previous point, so a resume never restarts a
 * half-finished sign-in flow or lands on a blocked page.
 */
export function resumePoint(url: string, previous: string | null): string | null {
  return isFilterablePage(url) && !classifyShortsUrl(url).isShorts ? url : previous;
}

/**
 * Connects the pure browser state to a WebView instance. Native events are reduced to codes,
 * progress and flags here; URLs, titles and descriptions are not stored in state or logged.
 */
export function useBrowserController(options: BrowserControllerOptions = {}): BrowserController {
  const confirmExternalOpen = options.confirmExternalOpen ?? confirmWithAlert;
  const openExternalUrl = options.openExternalUrl ?? openWithLinking;
  const active = options.active ?? true;
  const suspended = options.suspended ?? false;

  const [state, dispatch] = useReducer(browserReducer, initialBrowserState);
  const [source, setSource] = useState<WebViewSource>(HOME_SOURCE);
  const [tone, setTone] = useState<PageTone>('system');
  const webViewRef = useRef<WebViewInstance | null>(null);
  const externalPromptOpen = useRef(false);
  /** Area of the current top-level page, from the latest navigation report. */
  const currentArea = useRef<AllowedArea | null>(null);
  /** The unauthorized page being left (in memory only), so repeated reports act once. */
  const leaving = useRef<{ readonly url: string; readonly at: number } | null>(null);
  /** The current page is a sign-in page (from the latest navigation report). */
  const [signInPage, setSignInPage] = useState(false);
  /** This WebView was created on the return from the background: hold its media (M6.1). */
  const [holdMedia, setHoldMedia] = useState(false);
  // Last top-level page the policy allowed, kept in memory only (never stored or logged), to
  // reopen it after a background suspension.
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  /** The WebView was removed for a suspension and has not been recreated yet. */
  const [awaitingRecreate, setAwaitingRecreate] = useState(false);
  const requested: BrowserSuspension = !suspended ? 'none' : signInPage ? 'kept' : 'removed';
  // A WebView removed for the background is recreated at the resume point when the suspension
  // ends; a kept sign-in page needs nothing. Done during render (React's pattern for state that
  // follows a prop), so no WebView with the previous source is ever created in between.
  if (requested === 'removed' && !awaitingRecreate) {
    setAwaitingRecreate(true);
  } else if (requested === 'none' && awaitingRecreate) {
    setAwaitingRecreate(false);
    setSignInPage(false);
    setHoldMedia(true);
    setSource({ uri: resumeUrl ?? HOME_URL });
    dispatch({ type: 'remount' });
  }
  const suspension: BrowserSuspension =
    requested === 'none' && awaitingRecreate ? 'removed' : requested;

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

  // Development diagnostics: one line per WebView instance (no URL).
  useEffect(() => {
    devLog('browser', { event: 'webview-created', generation: state.generation, holdMedia });
    // Logged once per instance; `holdMedia` is set in the same render as the new generation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.generation]);

  // Leaving Watch keeps the page but stops its media (best effort; see PAUSE_MEDIA_SCRIPT).
  // Nothing is sent to a sign-in page, which plays no media (CLAUDE.md: no scripts on login pages).
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active && currentArea.current !== 'auth') {
      webViewRef.current?.injectJavaScript(PAUSE_MEDIA_SCRIPT);
    }
    wasActive.current = active;
  }, [active]);

  // Recreates the WebView at the home page. Setting `source` to an equal URL would be ignored
  // (iOS compares with the previous source, Android with the current URL). Cookies and website
  // storage are shared by WebView instances and are not affected.
  const remountAt = (uri: string) => {
    currentArea.current = null;
    setSignInPage(false);
    setTone(pageTone(uri));
    setHoldMedia(false);
    setSource({ uri });
    dispatch({ type: 'remount' });
  };
  const goHome = () => remountAt(HOME_URL);

  // After website data is cleared, the open page still has its old in-memory state: start again.
  const resetCount = useBrowserSession((session) => session.resetCount);
  const handledResets = useRef(resetCount);
  useEffect(() => {
    if (resetCount !== handledResets.current) {
      handledResets.current = resetCount;
      currentArea.current = null;
      setSignInPage(false);
      setTone('system');
      setHoldMedia(false);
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

  /** Opens an allowed new-window request in this WebView (see `buildNavigateScript`). */
  const openInPlace = (url: string) => {
    if (currentArea.current === 'youtube') {
      webViewRef.current?.injectJavaScript(buildNavigateScript(url));
      return;
    }
    // No YouTube page to navigate (for example a sign-in page): load it as the source, with a
    // new WebView if the source would not change.
    if (url === source.uri) {
      remountAt(url);
    } else {
      setSource({ uri: url });
    }
  };

  /**
   * A top-level page the policy denies was loaded anyway (Android's 250 ms fail-open): stop it
   * and return to the previous page, or to the home page without history.
   */
  const leaveUnauthorizedPage = (url: string, canGoBack: boolean) => {
    const at = Date.now();
    // Load start, history update and load end can each report the same page.
    if (leaving.current?.url === url && at - leaving.current.at < DUPLICATE_REPORT_MS) {
      return;
    }
    leaving.current = { url, at };
    devLog('browser', { event: 'unauthorized-page-left', action: canGoBack ? 'back' : 'home' });
    webViewRef.current?.stopLoading();
    if (canGoBack) {
      webViewRef.current?.goBack();
    } else {
      goHome();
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
    // New windows (target=_blank, window.open) on iOS. Android opens them in this WebView
    // instead (`setSupportMultipleWindows={false}` in YouTubeWebView), where they pass
    // onShouldStartLoadWithRequest like any other navigation.
    onOpenWindow: (event) => {
      const url = event.nativeEvent.targetUrl;
      const decision = decideNavigation(url, true);
      if (decision.action !== 'allow') {
        applyExternal(decision, url);
        return;
      }
      if (!shorts.vetoNavigation(url)) {
        openInPlace(url);
      }
    },
    onLoadProgress: (event) => dispatch({ type: 'progress', value: event.nativeEvent.progress }),
    onLoad: (event) => {
      dispatch({ type: 'loadFinished' });
      shorts.onPageLoaded(event.nativeEvent.url);
    },
    onMessage: (event) => shorts.onMessage(event.nativeEvent.data, event.nativeEvent.url),
    onError: (event) => {
      // Without this the library draws its own error view ("Error loading page", the native
      // domain, code and description) next to the WebView: under the app's error view, where
      // screen readers still reach it, or on its own for failures the app ignores.
      event.preventDefault();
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
      if (typeof navigation.url !== 'string') {
        return;
      }
      currentArea.current = pageArea(navigation.url);
      setSignInPage(currentArea.current === 'auth');
      setTone(pageTone(navigation.url));
      if (isUnauthorizedPage(navigation.url)) {
        leaveUnauthorizedPage(navigation.url, navigation.canGoBack === true);
        return;
      }
      const reported = navigation.url;
      setResumeUrl((previous) => resumePoint(reported, previous));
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

  return {
    state,
    source,
    webViewRef,
    handlers,
    injectedScript: holdMedia
      ? `${shorts.injectedScript}\n${MEDIA_HOLD_SCRIPT}`
      : shorts.injectedScript,
    suspension,
    shorts: {
      status: shorts.status,
      continueHome: shorts.continueHome,
      retryFilter: shorts.retryFilter,
    },
    pageTone: tone,
    goHome,
    retry,
  };
}
