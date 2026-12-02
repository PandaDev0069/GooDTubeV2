import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

import type { BrowserError } from '../state/loadErrors';
import { errorCopy } from './errorCopy';

interface Props {
  readonly error: BrowserError;
  readonly onRetry: () => void;
  readonly onGoHome: () => void;
}

/** Native error state shown over the WebView. Shows no URL and offers no certificate bypass. */
export function BrowserErrorView({ error, onRetry, onGoHome }: Props) {
  const palette = usePalette();
  const copy = errorCopy(error);
  return (
    <View
      style={[styles.container, { backgroundColor: palette.background }]}
      accessibilityLiveRegion="polite"
    >
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
        {copy.title}
      </Text>
      <Text style={[styles.message, { color: palette.textSecondary }]}>{copy.message}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: palette.accent, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={[styles.buttonText, { color: palette.onAccent }]}>Try again</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onGoHome}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: palette.surface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={[styles.buttonText, { color: palette.text }]}>Go to home page</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  message: {
    fontSize: 16,
    lineHeight: 22,
  },
  actions: {
    marginTop: 12,
    gap: 12,
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
