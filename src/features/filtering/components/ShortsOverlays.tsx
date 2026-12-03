import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, size, space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

import type { ShortsGuardStatus } from '../integration/useShortsGuard';

interface Props {
  readonly status: ShortsGuardStatus;
  readonly onContinueHome: () => void;
  readonly onRetryFilter: () => void;
}

/**
 * Native layers over the website for the Shorts guard. Covers take all touches, so the page below
 * cannot be used while a Shorts route is being left or while the filter is not running.
 */
export function ShortsOverlays({ status, onContinueHome, onRetryFilter }: Props) {
  if (status.recovery === 'recovering') {
    return (
      <Cover>
        <ActivityIndicator accessibilityLabel="Leaving Shorts" />
        <Message
          title="Shorts aren't available in GooDTube"
          body="Returning to the previous page."
        />
      </Cover>
    );
  }
  if (status.recovery === 'stopped') {
    return (
      <Cover>
        <Message
          title="Shorts aren't available in GooDTube"
          body="This page kept opening Shorts, so GooDTube stopped here."
        />
        <ActionButton label="Go to home page" onPress={onContinueHome} />
      </Cover>
    );
  }
  if (status.health === 'degraded') {
    return (
      <Cover>
        <Message
          title="The Shorts filter isn't running"
          body="GooDTube can't confirm that Shorts are hidden on this page, so the page is paused."
        />
        <ActionButton label="Reload home page" onPress={onRetryFilter} />
      </Cover>
    );
  }
  return status.notice ? <Notice /> : null;
}

function Cover({ children }: { readonly children: React.ReactNode }) {
  const palette = usePalette();
  return (
    <View
      style={[styles.cover, { backgroundColor: palette.background }]}
      accessibilityViewIsModal
      // Takes every touch so the page underneath cannot be used.
      onStartShouldSetResponder={() => true}
    >
      {children}
    </View>
  );
}

function Message({ title, body }: { readonly title: string; readonly body: string }) {
  const palette = usePalette();
  return (
    <View style={styles.message}>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
        {title}
      </Text>
      <Text style={[styles.body, { color: palette.textSecondary }]}>{body}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
}: {
  readonly label: string;
  readonly onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.accent, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={[styles.buttonLabel, { color: palette.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

function Notice() {
  const palette = usePalette();
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: palette.text }]}
    >
      <Text style={[styles.noticeText, { color: palette.background }]}>{NOTICE_TEXT}</Text>
    </View>
  );
}

const NOTICE_TEXT = "Shorts aren't available in GooDTube";

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xxl,
    gap: space.lg,
  },
  message: {
    alignItems: 'center',
    gap: space.sm,
    maxWidth: 420,
  },
  title: {
    ...type.headline,
    textAlign: 'center',
  },
  body: {
    ...type.body,
    textAlign: 'center',
  },
  button: {
    minHeight: size.touchTarget,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    ...type.button,
  },
  notice: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    bottom: space.lg,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  noticeText: {
    ...type.footnote,
    fontWeight: '600',
  },
});
