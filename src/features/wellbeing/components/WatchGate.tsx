import { useEffect, type ReactNode } from 'react';

import { useAccess, useAccessCoordinator } from '../state/WellbeingProvider';
import { BlockedScreen } from './BlockedScreen';

export interface WatchGateProps {
  /** Whether the Watch screen is focused. */
  readonly focused: boolean;
  /**
   * Renders the browser. `suspended` is true while the app is in the background, and after its
   * return until the policy has been evaluated again: the browser must then remove its WebView
   * (background playback prevention; a decision from before the background is not trusted).
   */
  readonly renderBrowser: (suspended: boolean) => ReactNode;
  readonly onOpenUsage: () => void;
  readonly onOpenSettings: () => void;
}

/**
 * Whether Watch shows the browser: the policy has been evaluated and access is granted. The one
 * condition the gate below uses; the tab layout reads it to hide the tab bar only over the browser
 * (M7.2), never over the blocked screen.
 */
export function useWatchAllowed(): boolean {
  return useAccess((state) => state.status === 'ready' && state.decision?.allowed === true);
}

/**
 * Access enforcement on the Watch screen (W04, M5.3). The browser exists only while the access
 * coordinator has evaluated the policy and granted access; otherwise the native blocked screen is
 * rendered in its place, which unmounts the WebView and with it all page audio and video. Page
 * scripts take no part in this decision.
 */
export function WatchGate({ focused, renderBrowser, onOpenUsage, onOpenSettings }: WatchGateProps) {
  const coordinator = useAccessCoordinator();
  const allowed = useWatchAllowed();
  const suspended = useAccess((state) => state.lifecycle === 'background' || state.revalidating);

  useEffect(() => {
    coordinator.setWatchFocused(focused);
  }, [coordinator, focused]);
  useEffect(() => () => coordinator.setWatchFocused(false), [coordinator]);

  useEffect(() => {
    if (!allowed) {
      return undefined;
    }
    coordinator.setBrowserMounted(true);
    return () => coordinator.setBrowserMounted(false);
  }, [allowed, coordinator]);

  if (!allowed) {
    return (
      <BlockedScreen focused={focused} onOpenUsage={onOpenUsage} onOpenSettings={onOpenSettings} />
    );
  }
  return renderBrowser(suspended);
}
