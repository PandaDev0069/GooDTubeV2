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
  /** Shorts filter page script (src/features/filtering); it exits at once outside YouTube pages. */
  readonly injectedScript: string;
  readonly backgroundColor: string;
  /** Hides the page from screen readers while a native view covers it (error view, sign-in cover). */
  readonly hiddenFromAccessibility: boolean;
}

/**
 * The official mobile website. No user-agent override and no cookie access. The only injected
 * script is the Shorts filter: the platforms add it to every top-level document (iOS document-start
 * user script, Android at page start), and it exits at its first statement unless the document is
 * an approved YouTube host, so it does nothing on sign-in or other pages.
 */
export function YouTubeWebView({
  source,
  webViewRef,
  handlers,
  injectedScript,
  backgroundColor,
  hiddenFromAccessibility,
}: Props) {
  return (
    <WebView<object>
      ref={webViewRef}
      source={source}
      originWhitelist={ALL_ORIGINS}
      style={[styles.webView, { backgroundColor }]}
      importantForAccessibility={hiddenFromAccessibility ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={hiddenFromAccessibility}
      webviewDebuggingEnabled={__DEV__}
      injectedJavaScriptBeforeContentLoaded={injectedScript}
      injectedJavaScriptBeforeContentLoadedForMainFrameOnly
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
      // Android: target=_blank links and window.open load in this WebView, so they pass the
      // navigation policy like any other page. With the library default (true) every such request
      // creates a hidden popup WebView that is never destroyed, and a website that reuses a named
      // window navigates it without the app noticing. The library warns that `false` exposes
      // CVE-2020-6506 (an iframe escaping into the top document); Android System WebView fixed it
      // in 83.0.4103.106 (June 2020). See docs/research/m6-audit.md.
      setSupportMultipleWindows={false}
      {...handlers}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    flex: 1,
  },
});
