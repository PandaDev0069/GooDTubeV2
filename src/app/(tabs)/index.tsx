import { router, useIsFocused } from 'expo-router';

import { BrowserScreen } from '@/features/browser/components/BrowserScreen';
import { WatchGate } from '@/features/wellbeing/components/WatchGate';

/**
 * Watch tab: the browser, behind the access gate (M5). While access is granted the tab navigator
 * keeps this screen (and its WebView) mounted while the Usage and Settings tabs are shown, so
 * switching tabs never reloads the page or the session. When access ends the gate replaces the
 * browser with the blocked screen.
 */
export default function WatchScreen() {
  const focused = useIsFocused();
  return (
    <WatchGate
      focused={focused}
      renderBrowser={(suspended) => <BrowserScreen active={focused} suspended={suspended} />}
      onOpenUsage={() => router.navigate('/usage')}
      onOpenSettings={() => router.navigate('/settings')}
    />
  );
}
