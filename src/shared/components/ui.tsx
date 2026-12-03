import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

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
      style={({ pressed }) => [styles.action, { opacity: inactive ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <Text style={[styles.actionLabel, { color: destructive ? palette.danger : palette.accent }]}>
        {label}
      </Text>
      {busy ? <ActivityIndicator color={palette.accent} /> : null}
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
    marginTop: 24,
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  footer: {
    fontSize: 13,
    marginTop: 6,
    marginHorizontal: 4,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    paddingVertical: 10,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
