import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, Text, type View } from 'react-native';

import { formatMinuteOfDay } from '@/features/wellbeing/presentation/format';
import { PRESSED_OPACITY, size, space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

/**
 * A full-width row showing a time of day in 24-hour HH:mm, read as "Start 07:00". Pressing it
 * opens the editor's time picker (M7.4). The row keeps a 48 dp minimum height at every text size.
 */
export function TimeField({
  ref,
  label,
  minuteOfDay,
  onPress,
}: {
  readonly ref?: Ref<ComponentRef<typeof View>>;
  readonly label: string;
  readonly minuteOfDay: number;
  readonly onPress: () => void;
}) {
  const palette = usePalette();
  const time = formatMinuteOfDay(minuteOfDay);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${time}`}
      accessibilityHint="Opens hour and minute wheels."
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? PRESSED_OPACITY : 1 }]}
    >
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <Text style={[styles.value, { color: palette.accent }]}>{time}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: size.listRow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.xs,
  },
  label: {
    ...type.callout,
    flexShrink: 1,
  },
  value: {
    ...type.title2,
    fontVariant: ['tabular-nums'],
  },
});
