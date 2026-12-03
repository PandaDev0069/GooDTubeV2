import { useState, type ReactNode } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  MAX_LIMIT_MINUTES,
  MIN_LIMIT_MINUTES,
  parseLimitMinutes,
} from '@/features/wellbeing/domain/dailyLimit';
import { overlappingWindowIds } from '@/features/wellbeing/domain/schedule';
import { StorageErrorView } from '@/features/wellbeing/components/StorageErrorView';
import { describeWindow, formatDuration } from '@/features/wellbeing/presentation/format';
import { useWellbeing } from '@/features/wellbeing/state/WellbeingProvider';
import { ActionButton, BodyText, Section, StateMessage } from '@/shared/components/ui';
import { usePalette } from '@/shared/theme/usePalette';

import { writeErrorMessage } from './writeErrors';

export interface SettingsScreenProps {
  /** Opens the editor for an existing blocked time, or a new one when `id` is `null`. */
  readonly onEditWindow: (id: number | null) => void;
  /** Extra sections from other features (browser site data), placed before "About". */
  readonly extraSections?: ReactNode;
  readonly appVersion: string;
}

/**
 * Native settings (M4.4). Every change is written to SQLite immediately; the screen shows what was
 * stored. There is deliberately no Shorts-filter or ad-filter switch (ADR-018, ADR-020).
 */
export function SettingsScreen({ onEditWindow, extraSections, appVersion }: SettingsScreenProps) {
  const palette = usePalette();
  const status = useWellbeing((state) => state.status);

  if (status === 'loading') {
    return <StateMessage title="Loading settings" loading />;
  }
  if (status === 'error') {
    return <StorageErrorView />;
  }
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <DailyLimitSection />
      <BlockedTimesSection onEditWindow={onEditWindow} />
      <UsageDataSection />
      {extraSections}
      <Section title="Filtering">
        <BodyText>Shorts are always hidden. There is no setting to turn this off.</BodyText>
        <BodyText secondary>Ads are not filtered; the website is shown as delivered.</BodyText>
      </Section>
      <Section title="About" footer="Settings and usage stay on this device. Nothing is uploaded.">
        <BodyText>GooDTube {appVersion}</BodyText>
      </Section>
    </ScrollView>
  );
}

function DailyLimitSection() {
  const palette = usePalette();
  const dailyLimit = useWellbeing((state) => state.dailyLimit);
  const saveDailyLimit = useWellbeing((state) => state.saveDailyLimit);
  const [text, setText] = useState(String(dailyLimit.minutes));
  const [message, setMessage] = useState<{ readonly error: boolean; readonly text: string } | null>(
    null,
  );

  const parsed = parseLimitMinutes(text);
  // Save stays available for an invalid value, so pressing it explains what is accepted.
  const edited = text.trim() !== String(dailyLimit.minutes);

  const toggle = async (enabled: boolean) => {
    setMessage(null);
    const result = await saveDailyLimit({ enabled, minutes: dailyLimit.minutes });
    if (!result.ok) {
      setMessage({ error: true, text: writeErrorMessage(result.code) });
    }
  };

  const saveMinutes = async () => {
    if (parsed === null) {
      setMessage({
        error: true,
        text: `Enter a whole number of minutes from ${MIN_LIMIT_MINUTES} to ${MAX_LIMIT_MINUTES}.`,
      });
      return;
    }
    const result = await saveDailyLimit({ enabled: dailyLimit.enabled, minutes: parsed });
    if (result.ok) {
      // The keyboard would otherwise stay over the tab bar; it stays open after an error.
      Keyboard.dismiss();
    }
    setMessage(
      result.ok
        ? { error: false, text: `Saved: ${formatDuration(parsed * 60_000)} per day.` }
        : { error: true, text: writeErrorMessage(result.code) },
    );
  };

  return (
    <Section
      title="Daily limit"
      footer="Counts time on the Watch screen while GooDTube is in the foreground. When the limit is reached, Watch closes until midnight."
    >
      <View style={styles.row}>
        <Text style={[styles.rowLabel, { color: palette.text }]}>Limit daily use</Text>
        <Switch
          accessibilityLabel="Limit daily use"
          style={styles.switch}
          value={dailyLimit.enabled}
          onValueChange={(enabled) => void toggle(enabled)}
        />
      </View>
      <View style={styles.row}>
        <Text style={[styles.rowLabel, { color: palette.text }]}>Minutes per day</Text>
        <View style={styles.inputGroup}>
          <TextInput
            accessibilityLabel="Minutes per day"
            accessibilityHint={`${MIN_LIMIT_MINUTES} to ${MAX_LIMIT_MINUTES}`}
            value={text}
            onChangeText={(value) => {
              setText(value);
              setMessage(null);
            }}
            onSubmitEditing={() => void saveMinutes()}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={4}
            style={[styles.input, { color: palette.text, backgroundColor: palette.background }]}
          />
          <ActionButton label="Save" disabled={!edited} onPress={() => void saveMinutes()} />
        </View>
      </View>
      {message === null ? null : (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole={message.error ? 'alert' : 'text'}
          style={[
            styles.message,
            { color: message.error ? palette.danger : palette.textSecondary },
          ]}
        >
          {message.text}
        </Text>
      )}
    </Section>
  );
}

function BlockedTimesSection({ onEditWindow }: Pick<SettingsScreenProps, 'onEditWindow'>) {
  const palette = usePalette();
  const windows = useWellbeing((state) => state.windows);
  const setWindowEnabled = useWellbeing((state) => state.setWindowEnabled);
  const [message, setMessage] = useState<string | null>(null);

  const toggle = async (id: number, enabled: boolean) => {
    setMessage(null);
    const result = await setWindowEnabled(id, enabled);
    if (!result.ok) {
      setMessage(writeErrorMessage(result.code));
    }
  };

  return (
    <Section
      title="Blocked times"
      footer="Blocked times repeat weekly. Overlapping times are combined. Watch is closed during a blocked time."
    >
      {windows.length === 0 ? <BodyText secondary>No blocked times.</BodyText> : null}
      {windows.map((window) => {
        const description = describeWindow(window);
        const overlaps =
          window.enabled &&
          overlappingWindowIds(
            window,
            windows.filter((other) => other.id !== window.id),
          ).length > 0;
        return (
          <View key={window.id} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${description}`}
              onPress={() => onEditWindow(window.id)}
              style={({ pressed }) => [styles.windowText, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[styles.rowLabel, { color: palette.text }]}>{description}</Text>
              {overlaps ? (
                <Text style={[styles.note, { color: palette.textSecondary }]}>
                  Overlaps another blocked time
                </Text>
              ) : null}
            </Pressable>
            <Switch
              // Screen readers add the state ("switch, off"), so the label names only the period.
              accessibilityLabel={`Use ${description}`}
              style={styles.switch}
              value={window.enabled}
              onValueChange={(enabled) => void toggle(window.id, enabled)}
            />
          </View>
        );
      })}
      {message === null ? null : (
        <Text accessibilityRole="alert" style={[styles.message, { color: palette.danger }]}>
          {message}
        </Text>
      )}
      <ActionButton label="Add blocked time" onPress={() => onEditWindow(null)} />
    </Section>
  );
}

function UsageDataSection() {
  const palette = usePalette();
  const clearUsage = useWellbeing((state) => state.clearUsage);
  const [message, setMessage] = useState<{ readonly error: boolean; readonly text: string } | null>(
    null,
  );

  const confirm = () => {
    Alert.alert(
      'Clear usage history?',
      'This deletes all recorded usage time on this device. Limits and blocked times are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            void clearUsage().then((result) =>
              setMessage(
                result.ok
                  ? { error: false, text: 'Usage history cleared.' }
                  : {
                      error: true,
                      text: 'Usage history could not be cleared. Nothing was deleted.',
                    },
              ),
            );
          },
        },
      ],
    );
  };

  return (
    <Section title="Usage data">
      <ActionButton label="Clear usage history" destructive onPress={confirm} />
      {message === null ? null : (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole={message.error ? 'alert' : 'text'}
          style={[
            styles.message,
            { color: message.error ? palette.danger : palette.textSecondary },
          ]}
        >
          {message.text}
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    fontSize: 16,
  },
  windowText: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  // The Android switch is 27 dp high by itself; the minimum keeps a 48 dp touch target.
  switch: {
    minWidth: 48,
    minHeight: 48,
  },
  note: {
    fontSize: 13,
    marginTop: 2,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    minWidth: 72,
    minHeight: 48,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 17,
    textAlign: 'right',
  },
  message: {
    fontSize: 14,
    paddingBottom: 10,
  },
});
