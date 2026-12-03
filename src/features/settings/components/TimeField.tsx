import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MINUTES_PER_DAY } from '@/features/wellbeing/domain/localDate';
import { formatMinuteOfDay } from '@/features/wellbeing/presentation/format';
import { PRESSED_OPACITY, radius, size, space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

export const MINUTE_STEP = 5;

function wrap(minuteOfDay: number): number {
  return ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/**
 * Time of day with hour and 5-minute steppers that wrap around midnight. Every button has a
 * spoken label and a 48 dp target; the value is read as "Start 07:00".
 */
export function TimeField({
  label,
  minuteOfDay,
  onChange,
}: {
  readonly label: string;
  readonly minuteOfDay: number;
  readonly onChange: (minuteOfDay: number) => void;
}) {
  const palette = usePalette();
  const step = (delta: number) => onChange(wrap(minuteOfDay + delta));
  return (
    <View style={styles.row}>
      <Text
        style={[styles.value, { color: palette.text }]}
        accessibilityLabel={`${label} ${formatMinuteOfDay(minuteOfDay)}`}
      >
        <Text style={[styles.label, { color: palette.textSecondary }]}>{label} </Text>
        {formatMinuteOfDay(minuteOfDay)}
      </Text>
      <View style={styles.controls}>
        <StepButton text="−1 h" spoken={`${label}: one hour earlier`} onPress={() => step(-60)} />
        <StepButton text="+1 h" spoken={`${label}: one hour later`} onPress={() => step(60)} />
        <StepButton
          text={`−${MINUTE_STEP}`}
          spoken={`${label}: ${MINUTE_STEP} minutes earlier`}
          onPress={() => step(-MINUTE_STEP)}
        />
        <StepButton
          text={`+${MINUTE_STEP}`}
          spoken={`${label}: ${MINUTE_STEP} minutes later`}
          onPress={() => step(MINUTE_STEP)}
        />
      </View>
    </View>
  );
}

function StepButton({
  text,
  spoken,
  onPress,
}: {
  readonly text: string;
  readonly spoken: string;
  readonly onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        { backgroundColor: palette.background, opacity: pressed ? PRESSED_OPACITY : 1 },
      ]}
    >
      <Text style={[styles.stepText, { color: palette.accent }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: space.sm,
    gap: space.sm,
  },
  label: {
    ...type.body,
  },
  value: {
    ...type.title2,
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  step: {
    minWidth: 56,
    minHeight: size.touchTarget,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    ...type.button,
  },
});
