import { StyleSheet, Text, View } from 'react-native';

import { FilledButton } from '@/shared/components/ui';
import { space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

import type { BrowserError } from '../state/loadErrors';
import { errorCopy } from './errorCopy';

interface Props {
  readonly error: BrowserError;
  readonly onRetry: () => void;
  readonly onGoHome: () => void;
}

/**
 * Native error state shown over the WebView. Shows no URL and offers no certificate bypass. With
 * no native toolbar (M7.2), its two buttons are the way out of a failed load.
 */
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
        <FilledButton label="Try again" onPress={onRetry} />
        <FilledButton label="Go to home page" variant="secondary" onPress={onGoHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    padding: space.xxl,
    gap: space.md,
  },
  title: {
    ...type.title2,
  },
  message: {
    ...type.callout,
  },
  actions: {
    marginTop: space.md,
    gap: space.md,
  },
});
