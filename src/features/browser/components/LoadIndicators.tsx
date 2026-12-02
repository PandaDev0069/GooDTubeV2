import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

/** 2 pt bar over the top edge of the page; takes no layout space. */
export function ProgressBar({ progress }: { readonly progress: number }) {
  const palette = usePalette();
  return (
    <View
      style={styles.track}
      pointerEvents="none"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Page loading"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <View
        style={[styles.bar, { width: `${progress * 100}%`, backgroundColor: palette.accent }]}
      />
    </View>
  );
}

/** Covers the WebView until the first page of a WebView instance has loaded. */
export function InitialLoadOverlay() {
  const palette = usePalette();
  return (
    <View style={[styles.overlay, { backgroundColor: palette.background }]} pointerEvents="none">
      <ActivityIndicator size="large" color={palette.accent} accessibilityLabel="Loading" />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  bar: {
    height: 2,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
