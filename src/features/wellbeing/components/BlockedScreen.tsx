import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton, BodyText, Section, StateMessage } from '@/shared/components/ui';
import { usePalette } from '@/shared/theme/usePalette';
import type { StorageErrorCode } from '@/storage/storageError';

import {
  describeInstant,
  describeReason,
  formatCountdown,
  formatDuration,
} from '../presentation/format';
import { useAccess, useAccessCoordinator, useNow, useWellbeing } from '../state/WellbeingProvider';

const STORAGE_MESSAGES: Readonly<Record<StorageErrorCode, string>> = {
  unavailable: 'Local data could not be opened.',
  'schema-too-new': 'Local data was saved by a newer version of GooDTube.',
  'migration-failed': 'Local data could not be upgraded to this version.',
  'invalid-data': 'Local data is damaged.',
  'invalid-input': 'Local data could not be read.',
  'not-found': 'Local data could not be read.',
  'query-failed': 'Local data could not be read.',
};

export interface BlockedScreenProps {
  /** Whether the Watch screen is focused (the countdown runs only then). */
  readonly focused: boolean;
  readonly onOpenUsage: () => void;
  readonly onOpenSettings: () => void;
}

/**
 * Shown on the Watch screen instead of the browser whenever access is not granted (M5.4): while
 * the policy initializes, when storage fails, or when a restriction applies. No WebView exists
 * while it is shown. There is deliberately no override, snooze or "continue" action; when the
 * restriction ends the browser returns on its own, at the home page and without playing anything.
 */
export function BlockedScreen({ focused, onOpenUsage, onOpenSettings }: BlockedScreenProps) {
  const palette = usePalette();
  const status = useAccess((state) => state.status);
  const decision = useAccess((state) => state.decision);
  const usedTodayMs = useAccess((state) => state.usedTodayMs);
  const usageNotSaved = useAccess((state) => state.usageNotSaved);
  const errorCode = useAccess((state) => state.errorCode);
  const dailyLimit = useWellbeing((state) => state.dailyLimit);
  const coordinator = useAccessCoordinator();
  const { now, calendar } = useNow(focused, 1_000);

  if (status === 'initializing' || decision === null) {
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: palette.background }]}>
        <StateMessage title="Checking viewing limits" loading />
      </SafeAreaView>
    );
  }

  if (decision.allowed) {
    // Access was just granted; the browser replaces this screen on the next render.
    return <View style={[styles.fill, { backgroundColor: palette.background }]} />;
  }

  const storageProblem = decision.reasons.includes('storage');
  const storageText = usageNotSaved
    ? 'Viewing time could not be saved, so Watch stays closed until saving works again.'
    : `${STORAGE_MESSAGES[errorCode ?? 'unavailable']} Watch stays closed until your limits can be read.`;
  const remaining = decision.nextAllowedAt === null ? null : decision.nextAllowedAt - now;

  return (
    <SafeAreaView
      edges={['top', 'right', 'left']}
      style={[styles.fill, { backgroundColor: palette.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
            {storageProblem ? 'Watch is unavailable' : 'Watch is blocked'}
          </Text>
          {decision.reasons.map((reason) => (
            <Text key={reason} style={[styles.reason, { color: palette.text }]}>
              {reason === 'storage' ? storageText : `${describeReason(reason)}.`}
            </Text>
          ))}
        </View>

        <Section title="Available again">
          {decision.nextAllowedAt === null || remaining === null ? (
            <BodyText>
              {storageProblem
                ? 'When local data can be read and saved again.'
                : 'No end time is known within the next 7 days. Change your limits in Settings.'}
            </BodyText>
          ) : (
            <>
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.countdown, { color: palette.text }]}
              >
                {remaining > 0 ? `In ${formatCountdown(remaining)}` : 'Checking…'}
              </Text>
              <BodyText secondary>
                {capitalize(describeInstant(decision.nextAllowedAt, now, calendar))}
              </BodyText>
            </>
          )}
        </Section>

        <Section title="Today">
          <Metric label="Used" value={formatDuration(usedTodayMs)} />
          <Metric
            label="Daily limit"
            value={dailyLimit.enabled ? formatDuration(dailyLimit.minutes * 60_000) : 'Off'}
          />
        </Section>

        <Section
          title="Options"
          footer="Playback has stopped. When Watch opens again it starts at the home page and nothing plays on its own."
        >
          {storageProblem ? (
            <ActionButton label="Try again" onPress={() => void coordinator.retry()} />
          ) : null}
          <ActionButton label="View usage" onPress={onOpenUsage} />
          <ActionButton label="Open settings" onPress={onOpenSettings} />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function capitalize(text: string): string {
  return text.length === 0 ? text : `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  const palette = usePalette();
  return (
    <View style={styles.metric} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.metricLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 32,
    gap: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  reason: {
    fontSize: 17,
    lineHeight: 23,
  },
  countdown: {
    fontSize: 22,
    fontWeight: '600',
    paddingTop: 10,
  },
  metric: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 15,
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '600',
  },
});
