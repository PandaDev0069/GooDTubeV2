import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePalette } from '@/shared/theme/usePalette';

import { useBrowserController } from '../hooks/useBrowserController';
import { isInitialLoadVisible, isProgressVisible } from '../state/browserState';
import { BrowserErrorView } from './BrowserErrorView';
import { InitialLoadOverlay, ProgressBar } from './LoadIndicators';
import { YouTubeWebView } from './YouTubeWebView';

/** Full-screen website view. Native chrome is limited to load and error states. */
export function BrowserScreen() {
  const palette = usePalette();
  const { state, webViewRef, handlers, retry, goHome } = useBrowserController();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.content}>
        <YouTubeWebView
          key={state.generation}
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
