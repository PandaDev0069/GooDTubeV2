import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePalette } from '@/shared/theme/usePalette';

/**
 * M0 placeholder for the Watch screen. The website browser is introduced in M1
 * (docs/03-development-plan.md); nothing here loads remote content.
 */
export default function WatchScreen() {
  const palette = usePalette();
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.card, { backgroundColor: palette.surface }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
          GooDTube
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Development shell. The browser is not implemented yet.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    alignSelf: 'stretch',
    borderRadius: 16,
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
});
