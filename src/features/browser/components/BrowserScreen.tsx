import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
 */
export function BrowserScreen() {
  const palette = usePalette();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { state, source, webViewRef, handlers, goBack, reload, goHome, retry } =
    useBrowserController();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.content}>
        <YouTubeWebView
          key={state.generation}
          source={source}
          webViewRef={webViewRef}
          handlers={handlers}
          backgroundColor={palette.background}
        />
        {isInitialLoadVisible(state) ? <InitialLoadOverlay /> : null}
        {isProgressVisible(state) ? <ProgressBar progress={state.progress} /> : null}
        {state.error === null ? null : (
          <BrowserErrorView error={state.error} onRetry={retry} onGoHome={goHome} />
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
