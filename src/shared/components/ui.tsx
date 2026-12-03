import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  DISABLED_OPACITY,
  PRESSED_OPACITY,
  radius,
  size,
  space,
  type,
} from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

/** Titled group of rows on a surface card. */
export function Section({
  title,
  footer,
  children,
}: {
  readonly title: string;
  readonly footer?: string;
  readonly children: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: palette.textSecondary }]}
      >
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: palette.surface }]}>{children}</View>
      {footer === undefined ? null : (
        <Text style={[styles.footer, { color: palette.textSecondary }]}>{footer}</Text>
      )}
    </View>
  );
}

export function BodyText({
  children,
  secondary = false,
}: {
  readonly children: ReactNode;
  readonly secondary?: boolean;
}) {
  const palette = usePalette();
  return (
    <Text style={[styles.body, { color: secondary ? palette.textSecondary : palette.text }]}>
      {children}
    </Text>
  );
}

/** A label and its value on one row, read as one item by screen readers. */
export function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  const palette = usePalette();
  return (
    <View style={styles.metric} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

/**
 * Result of an action under its row: secondary text, or `danger` with the alert role for an
 * error. Announced politely when it appears.
 */
export function StatusNote({
  children,
  error = false,
}: {
  readonly children: ReactNode;
  readonly error?: boolean;
}) {
  const palette = usePalette();
  return (
    <Text
      accessibilityLiveRegion="polite"
      accessibilityRole={error ? 'alert' : 'text'}
      style={[styles.note, { color: error ? palette.danger : palette.textSecondary }]}
    >
      {children}
    </Text>
  );
}

/** Text button filling a card row. */
export function ActionButton({
  label,
  hint,
  onPress,
  disabled = false,
  destructive = false,
  busy = false,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly destructive?: boolean;
  readonly busy?: boolean;
}) {
  const palette = usePalette();
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { opacity: inactive ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1 },
      ]}
    >
      <Text style={[styles.actionLabel, { color: destructive ? palette.danger : palette.accent }]}>
        {label}
      </Text>
      {busy ? <ActivityIndicator color={palette.accent} /> : null}
    </Pressable>
  );
}

/** Filled button for the main actions of a full-screen state: `primary` uses the accent. */
export function FilledButton({
  label,
  onPress,
  variant = 'primary',
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: 'primary' | 'secondary';
}) {
  const palette = usePalette();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.filled,
        {
          backgroundColor: primary ? palette.accent : palette.surface,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.filledLabel, { color: primary ? palette.onAccent : palette.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Centered message with optional actions, for loading and error states. */
export function StateMessage({
  title,
  message,
  loading = false,
  children,
}: {
  readonly title: string;
  readonly message?: string;
  readonly loading?: boolean;
  readonly children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View style={styles.state}>
      {loading ? <ActivityIndicator color={palette.accent} accessibilityLabel="Loading" /> : null}
      <Text accessibilityRole="header" style={[styles.stateTitle, { color: palette.text }]}>
        {title}
      </Text>
      {message === undefined ? null : (
        <Text style={[styles.body, styles.center, { color: palette.textSecondary }]}>
          {message}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: space.xxl,
    marginHorizontal: space.lg,
  },
  sectionTitle: {
    ...type.sectionTitle,
    marginBottom: space.sm,
    marginLeft: space.xs,
  },
  card: {
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
  },
  footer: {
    ...type.footnote,
    marginTop: space.sm,
    marginHorizontal: space.xs,
  },
  body: {
    ...type.body,
    paddingVertical: space.md,
  },
  center: {
    textAlign: 'center',
  },
  note: {
    ...type.footnote,
    paddingBottom: space.md,
  },
  metric: {
    minHeight: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    ...type.body,
  },
  metricValue: {
    ...type.headline,
  },
  action: {
    minHeight: size.touchTarget,
    minWidth: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionLabel: {
    ...type.action,
  },
  filled: {
    minHeight: size.touchTarget,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  filledLabel: {
    ...type.button,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xxl,
    gap: space.sm,
  },
  stateTitle: {
    ...type.headline,
    textAlign: 'center',
  },
});
