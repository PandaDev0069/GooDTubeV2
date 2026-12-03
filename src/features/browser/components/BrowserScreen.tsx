import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShortsOverlays } from '@/features/filtering/components/ShortsOverlays';
import { usePalette } from '@/shared/theme/usePalette';

import { useBrowserController } from '../hooks/useBrowserController';
import { isInitialLoadVisible, isProgressVisible } from '../state/browserState';
import { BrowserErrorView } from './BrowserErrorView';
import { BrowserToolbar } from './BrowserToolbar';
import { InitialLoadOverlay, ProgressBar } from './LoadIndicators';
import { YouTubeWebView } from './YouTubeWebView';

/**
 * Full-screen website view with a compact native toolbar. In landscape the toolbar is hidden to
 * leave the height to the video; Android hardware back and iOS edge swipes still navigate back.
 *
 * `suspended` is true while the app is in the background and until access is confirmed after its
 * return: the WebView is removed (unmounted), so no website audio or video can continue, and a new
 * one opens the last allowed page on return.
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
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const {
    state,
    source,
    webViewRef,
    handlers,
    injectedScript,
    shorts,
    goBack,
    reload,
    goHome,
    retry,
    suspension,
  } = useBrowserController({ active: active && !suspended, suspended });
  return (
    <SafeAreaView
      edges={isLandscape ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'left']}
      style={[styles.container, { backgroundColor: palette.background }]}
    >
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
              backgroundColor={palette.background}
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
          </>
        )}
      </View>
      {isLandscape ? null : (
        <BrowserToolbar
          canGoBack={state.canGoBack}
          onBack={goBack}
          onHome={goHome}
          onReload={reload}
        />
      )}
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
});
