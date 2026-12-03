import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

interface Props {
  readonly canGoBack: boolean;
  readonly onBack: () => void;
  readonly onHome: () => void;
  readonly onReload: () => void;
}

/** Compact native controls below the website: back, home page, reload. */
export function BrowserToolbar({ canGoBack, onBack, onHome, onReload }: Props) {
  const palette = usePalette();
  return (
    <View
      style={[styles.bar, { backgroundColor: palette.background, borderTopColor: palette.surface }]}
    >
      <ToolbarButton label="Back" hint="Previous page" disabled={!canGoBack} onPress={onBack} />
      <ToolbarButton label="Home" hint="Website home page" onPress={onHome} />
      <ToolbarButton label="Reload" hint="Reload this page" onPress={onReload} />
    </View>
  );
}

function ToolbarButton({
  label,
  hint,
  disabled = false,
  onPress,
}: {
  readonly label: string;
  readonly hint: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Text style={[styles.label, { color: palette.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
});
