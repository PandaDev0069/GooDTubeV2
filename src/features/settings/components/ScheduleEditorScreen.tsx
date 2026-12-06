import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  isOvernight,
  overlappingWindowIds,
  toggleWeekday,
  validateWindowInput,
  hasWeekday,
  type BlockedWindowInput,
  type WindowInputError,
} from '@/features/wellbeing/domain/schedule';
import type { Weekday } from '@/features/wellbeing/domain/localDate';
import {
  describeWindow,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
} from '@/features/wellbeing/presentation/format';
import { StorageErrorView } from '@/features/wellbeing/components/StorageErrorView';
import { useWellbeing } from '@/features/wellbeing/state/WellbeingProvider';
import { AppSwitch } from '@/shared/components/AppSwitch';
import { ActionButton, BodyText, Section, StateMessage } from '@/shared/components/ui';
import { radius, size, space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

import { writeErrorMessage } from './writeErrors';
import { moveAccessibilityFocus } from './accessibilityFocus';
import { TimeField } from './TimeField';
import { TimeWheelDialog } from './TimeWheelDialog';

const ERROR_TEXT: Readonly<Record<WindowInputError, string>> = {
  'no-weekdays': 'Choose at least one day.',
  'invalid-weekdays': 'The selected days are not valid.',
  'invalid-start': 'The start time is not valid.',
  'invalid-end': 'The end time is not valid.',
  'same-start-end': 'Start and end must differ. For a whole day, use the daily limit instead.',
};

type TimeFieldName = 'start' | 'end';

/** The dialog's state; `opening` counts openings, so each one starts a fresh selection. */
interface PickerState {
  readonly field: TimeFieldName;
  readonly opening: number;
  readonly open: boolean;
}

/** Wait for the dialog's fade-out before returning screen-reader focus to the row. */
const RETURN_FOCUS_DELAY_MS = 350;

const NEW_PERIOD: BlockedWindowInput = {
  enabled: true,
  weekdayMask: 0b001_1111,
  startMinute: 22 * 60,
  endMinute: 7 * 60,
};

/**
 * Adds or edits one blocked period. `windowId` is `null` for a new period. Saving writes to the
 * database first; the screen closes only after the write succeeded.
 */
export function ScheduleEditorScreen({
  windowId,
  onDone,
}: {
  readonly windowId: number | null;
  readonly onDone: () => void;
}) {
  const status = useWellbeing((state) => state.status);
  const windows = useWellbeing((state) => state.windows);
  const existing = windowId === null ? undefined : windows.find((w) => w.id === windowId);

  if (status === 'loading') {
    return <StateMessage title="Loading" loading />;
  }
  if (status === 'error') {
    return <StorageErrorView />;
  }
  if (windowId !== null && existing === undefined) {
    return (
      <StateMessage title="Blocked time not found" message="It may have been deleted.">
        <ActionButton label="Close" onPress={onDone} />
      </StateMessage>
    );
  }
  const initial: BlockedWindowInput =
    existing === undefined
      ? NEW_PERIOD
      : {
          enabled: existing.enabled,
          weekdayMask: existing.weekdayMask,
          startMinute: existing.startMinute,
          endMinute: existing.endMinute,
        };
  return <EditorForm windowId={windowId} initial={initial} onDone={onDone} />;
}

function EditorForm({
  windowId,
  initial,
  onDone,
}: {
  readonly windowId: number | null;
  readonly initial: BlockedWindowInput;
  readonly onDone: () => void;
}) {
  const palette = usePalette();
  const windows = useWellbeing((state) => state.windows);
  const createWindow = useWellbeing((state) => state.createWindow);
  const updateWindow = useWellbeing((state) => state.updateWindow);
  const deleteWindow = useWellbeing((state) => state.deleteWindow);
  const [draft, setDraft] = useState<BlockedWindowInput>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [picker, setPicker] = useState<PickerState>({ field: 'start', opening: 0, open: false });
  const startRow = useRef<ComponentRef<typeof View>>(null);
  const endRow = useRef<ComponentRef<typeof View>>(null);

  const openPicker = (field: TimeFieldName) =>
    setPicker((current) => ({ field, opening: current.opening + 1, open: true }));

  const closePicker = () => {
    setPicker((current) => ({ ...current, open: false }));
    const row = picker.field === 'start' ? startRow : endRow;
    setTimeout(() => moveAccessibilityFocus(row.current), RETURN_FOCUS_DELAY_MS);
  };

  // Done changes only the field the dialog was opened for, in the draft; Add/Save writes it.
  const applyPicked = (minuteOfDay: number) => {
    setDraft((current) =>
      picker.field === 'start'
        ? { ...current, startMinute: minuteOfDay }
        : { ...current, endMinute: minuteOfDay },
    );
    closePicker();
  };

  const errors = validateWindowInput(draft);
  const overlaps = windows.filter((w) =>
    overlappingWindowIds(
      draft,
      windows.filter((other) => other.id !== windowId),
    ).includes(w.id),
  );

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const result =
      windowId === null ? await createWindow(draft) : await updateWindow(windowId, draft);
    setSaving(false);
    if (result.ok) {
      onDone();
    } else {
      setMessage(writeErrorMessage(result.code));
    }
  };

  const confirmDelete = () => {
    if (windowId === null) {
      return;
    }
    // Deleting removes the saved period, so the confirmation names it, not unsaved edits.
    const saved = windows.find((w) => w.id === windowId) ?? initial;
    Alert.alert('Delete this blocked time?', describeWindow(saved), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteWindow(windowId).then((result) => {
            if (result.ok) {
              onDone();
            } else {
              setMessage(writeErrorMessage(result.code));
            }
          });
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      // iOS 26 lays the screen out under the native header. UIKit then insets the content by the
      // part of the header that actually covers this view, so it is never inset twice.
      contentInsetAdjustmentBehavior="automatic"
    >
      <Section title="Days" footer="The period repeats every week on the days it starts.">
        <View style={styles.days}>
          {([0, 1, 2, 3, 4, 5, 6] as const).map((weekday: Weekday) => {
            const selected = hasWeekday(draft.weekdayMask, weekday);
            return (
              <Pressable
                key={weekday}
                accessibilityRole="checkbox"
                accessibilityLabel={WEEKDAY_LONG[weekday]}
                accessibilityState={{ checked: selected }}
                onPress={() =>
                  setDraft((current) => ({
                    ...current,
                    weekdayMask: toggleWeekday(current.weekdayMask, weekday),
                  }))
                }
                style={[
                  styles.day,
                  {
                    backgroundColor: selected ? palette.accent : palette.background,
                  },
                ]}
              >
                <Text
                  style={[styles.dayText, { color: selected ? palette.onAccent : palette.text }]}
                >
                  {WEEKDAY_SHORT[weekday]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section
        title="Time"
        footer={
          isOvernight(draft)
            ? 'Ends the next day. A period that crosses midnight belongs to the day it starts.'
            : 'Blocked from the start time until just before the end time.'
        }
      >
        <TimeField
          ref={startRow}
          label="Start"
          minuteOfDay={draft.startMinute}
          onPress={() => openPicker('start')}
        />
        <TimeField
          ref={endRow}
          label="End"
          minuteOfDay={draft.endMinute}
          onPress={() => openPicker('end')}
        />
      </Section>
      <TimeWheelDialog
        visible={picker.open}
        opening={picker.opening}
        title={picker.field === 'start' ? 'Start time' : 'End time'}
        initialMinute={picker.field === 'start' ? draft.startMinute : draft.endMinute}
        onCancel={closePicker}
        onDone={applyPicked}
      />

      <Section title="Status">
        <View style={styles.switchRow}>
          <Text style={[styles.switchLabel, { color: palette.text }]}>Use this blocked time</Text>
          <AppSwitch
            accessibilityLabel="Use this blocked time"
            style={styles.switch}
            value={draft.enabled}
            onValueChange={(enabled) => setDraft((current) => ({ ...current, enabled }))}
          />
        </View>
      </Section>

      {errors.length === 0 ? null : (
        <View style={styles.messages} accessibilityLiveRegion="polite">
          {errors.map((error) => (
            <Text key={error} style={[styles.error, { color: palette.danger }]}>
              {ERROR_TEXT[error]}
            </Text>
          ))}
        </View>
      )}
      {overlaps.length === 0 ? null : (
        <Section title="Overlaps">
          <BodyText secondary>
            Overlaps with {overlaps.map(describeWindow).join('; ')}. Overlapping times are combined.
          </BodyText>
        </Section>
      )}
      {message === null ? null : (
        <Text
          accessibilityRole="alert"
          style={[styles.error, styles.messages, { color: palette.danger }]}
        >
          {message}
        </Text>
      )}

      <Section title="Actions">
        <ActionButton
          label={windowId === null ? 'Add blocked time' : 'Save changes'}
          disabled={errors.length > 0}
          busy={saving}
          onPress={() => void save()}
        />
        <ActionButton label="Cancel" onPress={onDone} />
        {windowId === null ? null : (
          <ActionButton label="Delete blocked time" destructive onPress={confirmDelete} />
        )}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: space.xxxl,
  },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingVertical: space.md,
  },
  day: {
    minWidth: size.touchTarget,
    minHeight: size.touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  dayText: {
    ...type.body,
    fontWeight: '600',
  },
  switchRow: {
    minHeight: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  // The Android switch is 27 dp high by itself; the minimum keeps a 48 dp touch target.
  switch: {
    minWidth: size.touchTarget,
    minHeight: size.touchTarget,
  },
  switchLabel: {
    flex: 1,
    ...type.callout,
  },
  messages: {
    marginHorizontal: space.xl,
    marginTop: space.md,
  },
  error: {
    ...type.body,
  },
});
