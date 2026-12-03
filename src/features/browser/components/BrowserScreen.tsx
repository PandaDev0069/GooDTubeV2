import { StatusBar } from 'expo-status-bar';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShortsOverlays } from '@/features/filtering/components/ShortsOverlays';
import { useIsLandscape } from '@/shared/layout/useIsLandscape';
import { resolveScheme } from '@/shared/theme/colors';
import { usePalette } from '@/shared/theme/usePalette';

import { useBrowserController } from '../hooks/useBrowserController';
import { WEBSITE_DARK_BACKGROUND, websiteBackground } from '../navigation/pageTone';
import { isInitialLoadVisible, isProgressVisible } from '../state/browserState';
import { BrowserErrorView } from './BrowserErrorView';
import { InitialLoadOverlay, ProgressBar } from './LoadIndicators';
import { YouTubeWebView } from './YouTubeWebView';

/**
 * The website, edge to edge between the status bar and the tab bar, with no native toolbar
 * (M7.2): the website's logo and navigation lead home, Android hardware back and iOS edge swipes
 * go back, and the error view and Shorts covers keep their own recovery buttons. The areas around
 * the page (status bar strip, landscape side bands) take the website's background for the page
 * shown, so a dark watch page is not framed in white; nothing in the page is changed.
 *
 * `suspended` is true while the app is in the background and until access is confirmed after its
 * return: the WebView is removed (unmounted), so no website audio or video can continue, and a new
 * one opens the last allowed page on return. A sign-in page is kept instead, behind a cover, so a
 * sign-in that needs another app is not restarted (M6.3).
 *
 * `active` is false while another tab is shown: the WebView stays mounted (no reload, session and
 * page kept), hardware back is left to the navigator and website media is paused. In portrait the
 * tab bar below handles the bottom safe area; in landscape the tab bar is hidden, so this screen
 * does.
 */
export function BrowserScreen({
  active = true,
  suspended = false,
}: { readonly active?: boolean; readonly suspended?: boolean } = {}) {
  const palette = usePalette();
  const isLandscape = useIsLandscape();
  const {
    state,
    source,
    webViewRef,
    handlers,
    injectedScript,
    shorts,
    pageTone,
    goHome,
    retry,
    suspension,
  } = useBrowserController({ active: active && !suspended, suspended });
  const edgeColor = websiteBackground(pageTone, resolveScheme(useColorScheme()));
  return (
    <SafeAreaView
      testID="browser-screen"
      edges={isLandscape ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'left']}
      style={[styles.container, { backgroundColor: edgeColor }]}
    >
      {/* Light status bar icons over a dark page; the app's own setting applies otherwise. */}
      {active && edgeColor === WEBSITE_DARK_BACKGROUND ? <StatusBar style="light" /> : null}
      <View style={styles.content}>
        {suspension === 'removed' ? (
          // No WebView exists while the app is in the background (M5.3, background playback).
          <View testID="browser-suspended" style={styles.content} />
        ) : (
          <>
            <YouTubeWebView
              key={state.generation}
              source={source}
              webViewRef={webViewRef}
              handlers={handlers}
              injectedScript={injectedScript}
              backgroundColor={edgeColor}
              hiddenFromAccessibility={state.error !== null || suspension === 'kept'}
            />
            {isInitialLoadVisible(state) ? <InitialLoadOverlay /> : null}
            {isProgressVisible(state) ? <ProgressBar progress={state.progress} /> : null}
            {state.error === null ? (
              <ShortsOverlays
                status={shorts.status}
                onContinueHome={shorts.continueHome}
                onRetryFilter={shorts.retryFilter}
              />
            ) : (
              <BrowserErrorView error={state.error} onRetry={retry} onGoHome={goHome} />
            )}
            {suspension === 'kept' ? (
              <View
                testID="browser-suspended-cover"
                accessibilityViewIsModal
                // Takes every touch: the kept sign-in page cannot be used until access is confirmed.
                onStartShouldSetResponder={() => true}
                style={[styles.cover, { backgroundColor: palette.background }]}
              />
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  cover: {
    ...StyleSheet.absoluteFill,
  },
});
