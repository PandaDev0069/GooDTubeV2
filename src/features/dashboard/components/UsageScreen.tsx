import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { evaluateAccess } from '@/features/wellbeing/domain/access';
import { remainingMs, usedFraction } from '@/features/wellbeing/domain/dailyLimit';
import { formatLocalDate, parseLocalDate, weekdayOf } from '@/features/wellbeing/domain/localDate';
import { upcomingBlocks } from '@/features/wellbeing/domain/schedule';
import { StorageErrorView } from '@/features/wellbeing/components/StorageErrorView';
import {
  describeDecision,
  describeInstant,
  describeInterval,
  formatDuration,
  formatRemaining,
  formatShortDuration,
  historyLabel,
  WEEKDAY_LONG,
} from '@/features/wellbeing/presentation/format';
import { useAccess, useNow, useWellbeing } from '@/features/wellbeing/state/WellbeingProvider';
import { BodyText, Section, StateMessage } from '@/shared/components/ui';
import { usePalette } from '@/shared/theme/usePalette';

const MAX_UPCOMING = 5;
/** Bars are drawn against at least an hour, so a few minutes do not fill the chart. */
const MIN_CHART_SCALE_MS = 60 * 60_000;

/**
 * Native dashboard (W05). History comes from the database; today's usage, the remaining allowance
 * and the status come from the access coordinator, which adds time not yet saved, so the figures
 * match what is enforced (M5.5).
 */
export function UsageScreen({ focused }: { readonly focused: boolean }) {
  const palette = usePalette();
  const status = useWellbeing((state) => state.status);
  const dailyLimit = useWellbeing((state) => state.dailyLimit);
  const windows = useWellbeing((state) => state.windows);
  const recentUsage = useWellbeing((state) => state.recentUsage);
  const usageDate = useWellbeing((state) => state.usageDate);
  const refreshUsage = useWellbeing((state) => state.refreshUsage);
  const accessStatus = useAccess((state) => state.status);
  const accessDecision = useAccess((state) => state.decision);
  const liveUsedMs = useAccess((state) => state.usedTodayMs);
  const evaluatedAt = useAccess((state) => state.evaluatedAt);
  const { now, calendar } = useNow(focused, 5_000);

  const today = calendar.toLocal(now).date;
  const todayKey = formatLocalDate(today);

  // Re-read usage when the screen is shown and when the local date changes.
  useEffect(() => {
    if (focused && status === 'ready') {
      void refreshUsage();
    }
  }, [focused, status, refreshUsage]);
  useEffect(() => {
    if (status === 'ready' && usageDate !== null && usageDate !== todayKey) {
      void refreshUsage();
    }
  }, [status, usageDate, todayKey, refreshUsage]);

  if (status === 'loading') {
    return <StateMessage title="Loading usage" loading />;
  }
  if (status === 'error') {
    return <StorageErrorView />;
  }

  const storedToday = recentUsage.find((day) => day.localDate === todayKey)?.usedMs ?? 0;
  // The coordinator's figure includes unsaved time; it applies while it was taken today.
  const liveIsToday =
    accessStatus === 'ready' && formatLocalDate(calendar.toLocal(evaluatedAt).date) === todayKey;
  const usedToday = liveIsToday ? liveUsedMs : storedToday;
  const decision =
    liveIsToday && accessDecision !== null
      ? accessDecision
      : evaluateAccess({ now, dailyLimit, windows, usedTodayMs: usedToday, calendar });
  const statusText = describeDecision(decision, now, calendar);
  const remaining = remainingMs(dailyLimit, usedToday);
  const fraction = usedFraction(dailyLimit, usedToday);
  const blocks = upcomingBlocks(windows, now, calendar).slice(0, MAX_UPCOMING);
  const history = recentUsage.map((day) =>
    day.localDate === todayKey ? { ...day, usedMs: usedToday } : day,
  );
  const chartScaleMs = Math.max(MIN_CHART_SCALE_MS, ...history.map((day) => day.usedMs));

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
    >
      <Section
        title="Current status"
        footer="Time counts while the Watch screen is open and GooDTube is in the foreground."
      >
        <Text style={[styles.statusTitle, { color: palette.text }]}>{statusText.title}</Text>
        <BodyText secondary>{statusText.detail}</BodyText>
      </Section>

      <Section title="Today">
        <Metric label="Used" value={formatDuration(usedToday)} />
        <Metric
          label="Daily limit"
          value={dailyLimit.enabled ? formatDuration(dailyLimit.minutes * 60_000) : 'Off'}
        />
        <Metric
          label="Remaining"
          value={remaining === null ? 'No limit' : formatRemaining(remaining)}
        />
        {fraction === null ? null : (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Share of daily limit used"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
            style={[styles.track, { backgroundColor: palette.background }]}
          >
            <View
              style={[
                styles.fill,
                { backgroundColor: palette.accent, width: `${fraction * 100}%` },
              ]}
            />
          </View>
        )}
      </Section>

      <Section title="Last 7 days">
        <View style={styles.chart}>
          {history.map((day) => {
            const date = parseLocalDate(day.localDate);
            const label = date === null ? day.localDate : historyLabel(date, today);
            const spoken =
              date === null ? day.localDate : `${WEEKDAY_LONG[weekdayOf(date)]} ${day.localDate}`;
            return (
              <View
                key={day.localDate}
                accessible
                accessibilityLabel={`${spoken}: ${formatDuration(day.usedMs)}`}
                style={styles.bar}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.barValue, { color: palette.textSecondary }]}
                >
                  {formatShortDuration(day.usedMs)}
                </Text>
                <View style={styles.barArea}>
                  <View
                    testID={`usage-bar-${day.localDate}`}
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: palette.accent,
                        height: `${(day.usedMs / chartScaleMs) * 100}%`,
                      },
                    ]}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.barLabel, { color: palette.textSecondary }]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title="Upcoming restrictions">
        {remaining !== null && remaining > 0 ? (
          <BodyText>{`Daily limit: Watch closes after ${formatRemaining(remaining)} more today`}</BodyText>
        ) : null}
        {blocks.length === 0 ? (
          <BodyText secondary>No blocked times in the next 7 days.</BodyText>
        ) : (
          blocks.map((block) => (
            <BodyText key={block.start}>
              {block.start <= now
                ? `Now, until ${describeInstant(block.end, now, calendar)}`
                : describeInterval(block, now, calendar)}
            </BodyText>
          ))
        )}
      </Section>
    </ScrollView>
  );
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
  content: {
    paddingBottom: 32,
  },
  statusTitle: {
    fontSize: 17,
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
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 10,
  },
  fill: {
    height: '100%',
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 6,
  },
  bar: {
    flex: 1,
    alignItems: 'center',
  },
  barValue: {
    fontSize: 11,
    marginBottom: 4,
  },
  barArea: {
    height: 80,
    width: '70%',
    justifyContent: 'flex-end',
  },
  barFill: {
    borderRadius: 3,
    minHeight: 2,
  },
  barLabel: {
    fontSize: 12,
    marginTop: 4,
  },
});
