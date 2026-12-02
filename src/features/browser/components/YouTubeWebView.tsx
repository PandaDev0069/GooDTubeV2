import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import type {
  BrowserHandlers,
  WebViewInstance,
  WebViewSource,
} from '../hooks/useBrowserController';

/**
 * Every navigation must reach the app's policy. With the library default (`http://*`, `https://*`)
 * URLs outside the list are passed to the OS via `Linking.openURL` without confirmation and logged
 * with `console.warn`, so the list admits everything and `onShouldStartLoadWithRequest` decides.
 */
const ALL_ORIGINS: string[] = ['*'];

interface Props {
  readonly source: WebViewSource;
  readonly webViewRef: React.RefObject<WebViewInstance | null>;
  readonly handlers: BrowserHandlers;
  readonly backgroundColor: string;
}

/**
 * The unmodified official mobile website. No user-agent override, no injected scripts, no cookie
 * access. Only sanctioned platform settings are used.
 */
export function YouTubeWebView({ source, webViewRef, handlers, backgroundColor }: Props) {
  return (
    <WebView<object>
      ref={webViewRef}
      source={source}
      originWhitelist={ALL_ORIGINS}
      style={[styles.webView, { backgroundColor }]}
      webviewDebuggingEnabled={__DEV__}
      // Media, matching the system browsers: inline playback on iPhone, website full screen on
      // Android, no autoplay before a user gesture. Picture-in-picture is off because it would
      // continue playback outside the app (background playback is out of MVP scope).
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction
      allowsPictureInPictureMediaPlayback={false}
      allowsAirPlayForMediaPlayback={false}
      // iOS: edge swipes navigate page history (Android uses the hardware back button).
      allowsBackForwardNavigationGestures
      {...handlers}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    flex: 1,
  },
});
