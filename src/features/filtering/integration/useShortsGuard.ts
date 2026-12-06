import { useEffect, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { devLog } from '@/shared/logging/devLog';

import { parseFilterMessage } from '../bridge/filterMessages';
import { buildFilterScript, buildPauseScript } from '../script/buildFilterScript';
import { SHORTS_RULES } from '../shorts/rules';
import { classifyShortsUrl, isFilterablePage } from '../shorts/shortsUrl';
import {
  filterHealthReducer,
  HEALTH_TIMEOUT_MS,
  initialFilterHealth,
  type FilterStatus,
} from './health';
import {
  initialRecoveryState,
  onAllowedPage,
  onShortsDetected,
  resetRecovery,
  type RecoveryPhase,
  type RecoveryState,
} from './recovery';

/** How long the "Shorts are not available" notice stays visible. */
export const NOTICE_MS = 2_500;
/** If an action has not left the Shorts route after this time, the next step is taken. */
export const RECOVERY_WATCHDOG_MS = 3_000;

/** Browser operations the guard needs; supplied by the browser controller. */
export interface ShortsGuardBrowser {
  readonly injectJavaScript: (script: string) => void;
  readonly stopLoading: () => void;
  readonly goBack: () => void;
  readonly goHome: () => void;
}

export interface ShortsGuardStatus {
  readonly recovery: RecoveryPhase;
  readonly notice: boolean;
  readonly health: FilterStatus;
}

export interface ShortsGuard {
  /** Document-start script; the WebView prop must not change between renders. */
  readonly injectedScript: string;
  readonly status: ShortsGuardStatus;
  /** For `onShouldStartLoadWithRequest` and `onOpenWindow`: true when the URL must not load. */
  readonly vetoNavigation: (url: string) => boolean;
  /**
   * Every top-level URL the WebView reports (load start, history updates, load end), with the
   * history state from the same report.
   */
  readonly onNavigation: (url: string, canGoBack: boolean) => void;
  /** A top-level page finished loading. */
  readonly onPageLoaded: (url: string) => void;
  readonly onMessage: (data: unknown, url: string) => void;
  /** From the stopped state: continue on a fresh home page. */
  readonly continueHome: () => void;
  /** From the degraded state: reload the page. */
  readonly retryFilter: () => void;
}

/** The page script for a platform. The Open App rule is iOS only (ADR-052); Android's is unchanged. */
export function filterScriptFor(os: typeof Platform.OS): string {
  return buildFilterScript(SHORTS_RULES, { hideOpenAppButton: os === 'ios' });
}

const FILTER_SCRIPT = filterScriptFor(Platform.OS);
const PAUSE_SCRIPT = buildPauseScript();

/**
 * Layered Shorts enforcement (ADR-004). Layer 1 vetoes Shorts navigation; layer 2 is the page
 * script; layer 3 detects a Shorts route after the fact from the WebView's own navigation reports
 * (independent of the veto and of the page script) and recovers.
 */
export function useShortsGuard(
  browser: ShortsGuardBrowser,
  now: () => number = Date.now,
): ShortsGuard {
  const [health, dispatchHealth] = useReducer(filterHealthReducer, initialFilterHealth);
  const [recovery, setRecovery] = useState<RecoveryPhase>('idle');
  const [notice, setNotice] = useState(false);
  const recoveryRef = useRef<RecoveryState>(initialRecoveryState);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdogTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const healthTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const browserRef = useRef(browser);
  // History state from the latest navigation report (React state would lag one render behind).
  const canGoBackRef = useRef(false);
  useEffect(() => {
    browserRef.current = browser;
  });

  useEffect(
    () => () => {
      for (const timer of [noticeTimer, watchdogTimer, healthTimer]) {
        if (timer.current !== null) {
          clearTimeout(timer.current);
        }
      }
    },
    [],
  );

  const clearTimer = (timer: React.RefObject<ReturnType<typeof setTimeout> | null>) => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const showNotice = () => {
    setNotice(true);
    clearTimer(noticeTimer);
    noticeTimer.current = setTimeout(() => {
      noticeTimer.current = null;
      setNotice(false);
    }, NOTICE_MS);
  };

  const applyRecovery = (next: RecoveryState) => {
    recoveryRef.current = next;
    setRecovery(next.phase);
  };

  const detectShorts = (key: string, source: string, force = false) => {
    const b = browserRef.current;
    const result = onShortsDetected(recoveryRef.current, {
      key,
      now: now(),
      canGoBack: canGoBackRef.current,
      force,
    });
    applyRecovery(result.state);
    if (result.action === 'none') {
      return;
    }
    devLog('shorts-guard', {
      detected: source,
      action: result.action,
      forced: force,
      canGoBack: canGoBackRef.current,
    });
    b.stopLoading();
    b.injectJavaScript(PAUSE_SCRIPT);
    clearTimer(watchdogTimer);
    if (result.action === 'go-back') {
      b.goBack();
    } else if (result.action === 'go-home') {
      b.goHome();
    }
    if (result.action !== 'stop') {
      watchdogTimer.current = setTimeout(() => {
        watchdogTimer.current = null;
        if (recoveryRef.current.phase === 'recovering') {
          detectShorts(key, 'watchdog', true);
        }
      }, RECOVERY_WATCHDOG_MS);
    }
  };

  const onNavigation = (url: string, canGoBack: boolean) => {
    if (typeof url !== 'string') {
      return;
    }
    canGoBackRef.current = canGoBack === true;
    if (classifyShortsUrl(url).isShorts) {
      detectShorts(url, 'navigation');
      return;
    }
    if (recoveryRef.current.phase === 'recovering') {
      devLog('shorts-guard', { recovered: true });
      clearTimer(watchdogTimer);
      applyRecovery(onAllowedPage(recoveryRef.current));
    }
  };

  const onPageLoaded = (url: string) => {
    const filterable = typeof url === 'string' && isFilterablePage(url);
    dispatchHealth({ type: 'pageLoaded', filterable });
    clearTimer(healthTimer);
    if (!filterable) {
      return;
    }
    // Re-injection is idempotent; it covers an early script that did not run (Android evaluates it
    // from onPageStarted) and asks the running instance for a fresh report.
    browserRef.current.injectJavaScript(FILTER_SCRIPT);
    healthTimer.current = setTimeout(() => {
      healthTimer.current = null;
      dispatchHealth({ type: 'timeout' });
    }, HEALTH_TIMEOUT_MS);
  };

  const onMessage = (data: unknown, url: string) => {
    const message = parseFilterMessage(data);
    if (message === null) {
      return;
    }
    switch (message.type) {
      case 'health':
        devLog('shorts-filter', {
          ok: message.ok,
          version: message.version,
          has: message.has,
          css: message.css,
          items: message.items,
          navigation: message.navigation,
          channelTabs: message.channelTabs,
          unmarked: message.unmarked,
          batches: message.batches,
          nodes: message.nodes,
          maxMs: message.maxMs,
          totalMs: message.totalMs,
        });
        clearTimer(healthTimer);
        dispatchHealth({ type: 'report', report: message, expectedVersion: SHORTS_RULES.version });
        return;
      case 'blocked-click':
        devLog('shorts-guard', { blocked: 'click' });
        showNotice();
        return;
      case 'route':
        // A hint only: the app acts on the URL the WebView itself reports, not on the message.
        if (typeof url === 'string' && classifyShortsUrl(url).isShorts) {
          detectShorts(url, 'page-message');
        }
        return;
    }
  };

  const vetoNavigation = (url: string) => {
    if (typeof url !== 'string' || !classifyShortsUrl(url).isShorts) {
      return false;
    }
    devLog('shorts-guard', { blocked: 'navigation-veto' });
    showNotice();
    return true;
  };

  const continueHome = () => {
    clearTimer(watchdogTimer);
    applyRecovery(resetRecovery());
    browserRef.current.goHome();
  };

  const retryFilter = () => {
    dispatchHealth({ type: 'reset' });
    browserRef.current.goHome();
  };

  return {
    injectedScript: FILTER_SCRIPT,
    status: { recovery, notice, health: health.status },
    vetoNavigation,
    onNavigation,
    onPageLoaded,
    onMessage,
    continueHome,
    retryFilter,
  };
}
