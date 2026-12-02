import { useIsFocused } from 'expo-router';

import { BrowserScreen } from '@/features/browser/components/BrowserScreen';

/**
 * Watch tab: the browser. The tab navigator keeps this screen (and its WebView) mounted while the
 * Usage and Settings tabs are shown, so switching tabs never reloads the page or the session.
 */
export default function WatchScreen() {
  return <BrowserScreen active={useIsFocused()} />;
}
