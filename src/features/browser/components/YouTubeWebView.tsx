import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import type { BrowserHandlers, WebViewInstance } from '../hooks/useBrowserController';
import { HOME_URL } from '../navigation/urlPolicy';

/**
 * Every navigation must reach the app's policy. With the library default (`http://*`, `https://*`)
 * URLs outside the list are passed to the OS via `Linking.openURL` without confirmation and logged
 * with `console.warn`, so the list admits everything and `onShouldStartLoadWithRequest` decides.
 */
const ALL_ORIGINS: string[] = ['*'];

interface Props {
  readonly webViewRef: React.RefObject<WebViewInstance | null>;
  readonly handlers: BrowserHandlers;
  readonly backgroundColor: string;
}

/**
 * The unmodified official mobile website. No user-agent override, no injected scripts, no cookie
 * access. Only sanctioned platform settings are used.
 */
export function YouTubeWebView({ webViewRef, handlers, backgroundColor }: Props) {
  return (
    <WebView<object>
      ref={webViewRef}
      source={{ uri: HOME_URL }}
      originWhitelist={ALL_ORIGINS}
      style={[styles.webView, { backgroundColor }]}
      webviewDebuggingEnabled={__DEV__}
      {...handlers}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    flex: 1,
  },
});
