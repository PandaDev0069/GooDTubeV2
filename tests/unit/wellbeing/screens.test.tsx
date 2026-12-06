import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import {
  AccessibilityInfo,
  Alert,
  type AlertButton,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { UsageScreen } from '@/features/dashboard/components/UsageScreen';
import { ScheduleEditorScreen } from '@/features/settings/components/ScheduleEditorScreen';
import { SettingsScreen } from '@/features/settings/components/SettingsScreen';
import { wheelRowHeight } from '@/features/settings/components/timeWheel';
import { WHEEL_QUIET_MS } from '@/features/settings/components/TimeWheelDialog';
import { WellbeingProvider } from '@/features/wellbeing/state/WellbeingProvider';

import { createTestDeps, type TestDeps } from '../../support/wellbeingDeps';

let deps: TestDeps;
let alertSpy: jest.SpyInstance;

beforeEach(() => {
  // Monday 2026-12-07 12:00 in Tokyo.
  deps = createTestDeps({ now: Date.parse('2026-12-07T12:00:00+09:00') });
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 750, height: 1334 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderWith(element: React.ReactElement) {
  await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <WellbeingProvider deps={deps}>{element}</WellbeingProvider>
    </SafeAreaProvider>,
  );
  // The provider opens the database and loads before the screen shows data.
  await waitFor(() =>
    expect(screen.queryByRole('header', { name: /^Loading/ })).not.toBeOnTheScreen(),
  );
}

/** Wheel row height in tests: the Jest window reports a font scale of 2. */
const ROW = wheelRowHeight(2);

function scrollEvent(y: number) {
  return { nativeEvent: { contentOffset: { x: 0, y } } };
}

function dialog() {
  return screen.getByTestId('time-wheel-dialog');
}

/** The adjustable control a screen reader sees for a column. */
function wheel(name: 'Hour' | 'Minute') {
  return within(dialog()).getByRole('adjustable', { name });
}

/** The column's scroll view, hidden from screen readers. */
function scrollView(column: 'hour' | 'minute') {
  return screen.getByTestId(`time-wheel-${column}`, { includeHiddenElements: true });
}

async function openPicker(field: 'Start' | 'End') {
  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${field} \\d\\d:\\d\\d$`) }));
  });
  expect(dialog()).toBeOnTheScreen();
}

/** A fling that ends with momentum at `value` (or at `landAt` rows, past an end). */
async function fling(column: 'hour' | 'minute', value: number, landAt: number = value) {
  const view = scrollView(column);
  await act(async () => {
    fireEvent(view, 'touchStart');
    fireEvent(view, 'scrollBeginDrag', scrollEvent(0));
    fireEvent.scroll(view, scrollEvent((landAt * ROW) / 2));
    fireEvent(view, 'touchEnd');
    fireEvent(view, 'scrollEndDrag', scrollEvent((landAt * ROW) / 2));
    fireEvent(view, 'momentumScrollBegin', scrollEvent((landAt * ROW) / 2));
    fireEvent.scroll(view, scrollEvent(landAt * ROW));
    fireEvent(view, 'momentumScrollEnd', scrollEvent(landAt * ROW));
  });
  // A landing past an end is snapped back once; it settles at the end value after a quiet period.
  await waitFor(() =>
    expect(wheel(column === 'hour' ? 'Hour' : 'Minute')).toHaveAccessibilityValue({
      text: String(value).padStart(2, '0'),
    }),
  );
}

async function adjust(name: 'Hour' | 'Minute', actionName: string, times = 1) {
  for (let i = 0; i < times; i += 1) {
    await act(async () => {
      fireEvent(wheel(name), 'accessibilityAction', { nativeEvent: { actionName } });
    });
  }
}

async function pressDone() {
  await act(async () => {
    fireEvent.press(within(dialog()).getByRole('button', { name: 'Done' }));
  });
}

async function pressCancel() {
  await act(async () => {
    fireEvent.press(within(dialog()).getByRole('button', { name: 'Cancel' }));
  });
}

/** Opens the field's dialog, flings both wheels to the time and presses Done. */
async function pickTime(field: 'Start' | 'End', hour: number, minute: number) {
  await openPicker(field);
  await fling('hour', hour);
  await fling('minute', minute);
  await pressDone();
  await waitFor(() => expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen());
}

async function pressAlertButton(text: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as AlertButton[] | undefined;
  const button = buttons?.find((b) => b.text === text);
  if (button === undefined) {
    throw new Error(`No alert button ${text}`);
  }
  await act(async () => {
    button.onPress?.();
  });
}

async function storedSettings() {
  return deps
    .db()
    .getFirst(
      'SELECT daily_limit_enabled AS enabled, daily_limit_minutes AS minutes FROM app_settings',
    );
}

describe('Settings screen', () => {
  const onEditWindow = jest.fn();
  const renderSettings = () =>
    renderWith(<SettingsScreen onEditWindow={onEditWindow} appVersion="0.1.0" />);

  beforeEach(() => onEditWindow.mockClear());

  it('turns the daily limit on and off in storage', async () => {
    await renderSettings();
    const toggle = screen.getByRole('switch', { name: 'Limit daily use' });
    expect(toggle.props.value).toBe(false);
    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
    });
    expect(await storedSettings()).toEqual({ enabled: 1, minutes: 60 });
    expect(screen.getByRole('switch', { name: 'Limit daily use' }).props.value).toBe(true);
  });

  it('saves a valid custom duration and rejects invalid input', async () => {
    await renderSettings();
    const input = screen.getByLabelText('Minutes per day');
    for (const bad of ['0', '1441', 'abc', '']) {
      await act(async () => {
        fireEvent.changeText(input, bad);
      });
      await act(async () => {
        fireEvent(input, 'submitEditing');
      });
      expect(screen.getByText(/Enter a whole number of minutes from 1 to 1440/)).toBeOnTheScreen();
      expect(await storedSettings()).toEqual({ enabled: 0, minutes: 60 });
    }
    await act(async () => {
      fireEvent.changeText(input, '90');
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    });
    expect(screen.getByText('Saved: 1 h 30 min per day.')).toBeOnTheScreen();
    expect(await storedSettings()).toEqual({ enabled: 0, minutes: 90 });
  });

  it('closes the keyboard after a successful save only', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    await renderSettings();
    const input = screen.getByLabelText('Minutes per day');
    await act(async () => {
      fireEvent.changeText(input, '0');
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    });
    expect(dismiss).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.changeText(input, '45');
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    });
    expect(screen.getByText('Saved: 45 min per day.')).toBeOnTheScreen();
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('explains an invalid daily limit when Save is pressed', async () => {
    await renderSettings();
    const input = screen.getByLabelText('Minutes per day');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    for (const bad of ['0', '1441', '']) {
      await act(async () => {
        fireEvent.changeText(input, bad);
      });
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      });
      expect(screen.getByText(/Enter a whole number of minutes from 1 to 1440/)).toBeOnTheScreen();
      expect(await storedSettings()).toEqual({ enabled: 0, minutes: 60 });
    }
    await act(async () => {
      fireEvent.changeText(input, ' 60 ');
    });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('lists blocked times, toggles them and opens the editor', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 31, 420, 540), (1, 1, 480, 600), (0, 16, 1380, 120)',
    );
    await renderSettings();
    expect(screen.getByText('Weekdays · 07:00–09:00')).toBeOnTheScreen();
    expect(screen.getByText('Fri · 23:00–02:00 (next day)')).toBeOnTheScreen();
    // The two enabled Monday periods overlap; the disabled one does not count.
    expect(screen.getAllByText('Overlaps another blocked time')).toHaveLength(2);
    await act(async () => {
      fireEvent(
        screen.getByRole('switch', { name: 'Use Fri · 23:00–02:00 (next day)' }),
        'valueChange',
        true,
      );
    });
    expect(
      await deps.db().getFirst('SELECT enabled FROM blocked_windows WHERE weekday_mask = 16'),
    ).toEqual({
      enabled: 1,
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Edit Weekdays · 07:00–09:00' }));
    });
    expect(onEditWindow).toHaveBeenCalledWith(expect.any(Number));
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Add blocked time' }));
    });
    expect(onEditWindow).toHaveBeenLastCalledWith(null);
  });

  it('confirms before clearing usage history and does nothing on cancel', async () => {
    await renderSettings();
    await deps.db().run("INSERT INTO daily_usage VALUES ('2026-12-07', 5000)");
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Clear usage history' }));
    });
    expect(alertSpy).toHaveBeenCalledWith(
      'Clear usage history?',
      expect.any(String),
      expect.any(Array),
    );
    await pressAlertButton('Cancel');
    expect(await deps.db().getAll('SELECT * FROM daily_usage')).toHaveLength(1);

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Clear usage history' }));
    });
    await pressAlertButton('Clear');
    expect(await deps.db().getAll('SELECT * FROM daily_usage')).toEqual([]);
    expect(screen.getByText('Usage history cleared.')).toBeOnTheScreen();
  });

  it('has no switch for Shorts or ad filtering', async () => {
    await renderSettings();
    const switches = screen.getAllByRole('switch');
    for (const control of switches) {
      expect(String(control.props.accessibilityLabel)).not.toMatch(/short|ad filter|ads/i);
    }
    expect(
      screen.getByText('Shorts are always hidden. There is no setting to turn this off.'),
    ).toBeOnTheScreen();
  });

  it('shows a storage error with retry and a confirmed reset', async () => {
    deps.failOpen(true);
    await renderSettings();
    expect(screen.getByRole('header', { name: 'Settings unavailable' })).toBeOnTheScreen();
    deps.failOpen(false);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(screen.getByRole('switch', { name: 'Limit daily use' })).toBeOnTheScreen();
  });

  it('deletes local data only after confirmation', async () => {
    deps.failOpen(true);
    await renderSettings();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Delete local data and start over' }));
    });
    await pressAlertButton('Cancel');
    expect(deps.deleteCount()).toBe(0);
    deps.failOpen(false);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Delete local data and start over' }));
    });
    await pressAlertButton('Delete');
    expect(deps.deleteCount()).toBe(1);
    expect(screen.getByRole('switch', { name: 'Limit daily use' })).toBeOnTheScreen();
  });
});

describe('Schedule editor', () => {
  const onDone = jest.fn();
  beforeEach(() => onDone.mockClear());

  async function rows() {
    return deps
      .db()
      .getAll(
        'SELECT enabled, weekday_mask AS mask, start_minute AS s, end_minute AS e FROM blocked_windows',
      );
  }

  async function seededIds(): Promise<number[]> {
    return (await deps.db().getAll('SELECT id FROM blocked_windows ORDER BY id')).map(
      (row) => (row as { id: number }).id,
    );
  }

  it('adds a new overnight period with weekday selection', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    expect(screen.getByText(/Ends the next day/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'End 07:00' })).toBeOnTheScreen();
    // Default Mon–Fri; add Saturday, remove Monday.
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox', { name: 'Saturday' }));
      fireEvent.press(screen.getByRole('checkbox', { name: 'Monday' }));
    });
    expect(screen.getByRole('checkbox', { name: 'Saturday' }).props.accessibilityState).toEqual({
      checked: true,
    });
    await pickTime('Start', 23, 0);
    await pickTime('End', 6, 55);
    expect(screen.getByRole('button', { name: 'Start 23:00' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'End 06:55' })).toBeOnTheScreen();
    // Done changes the draft only; Add writes it.
    expect(await rows()).toEqual([]);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Add blocked time' }));
    });
    expect(await rows()).toEqual([{ enabled: 1, mask: 0b0111110, s: 23 * 60, e: 6 * 60 + 55 }]);
    expect(onDone).toHaveBeenCalled();
  });

  it('titles the dialog by field and offers labelled Hour and Minute columns', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
    await openPicker('End');
    expect(screen.getByRole('header', { name: 'End time' })).toBeOnTheScreen();
    expect(wheel('Hour')).toHaveAccessibilityValue({ min: 0, max: 23, now: 7, text: '07' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ min: 0, max: 59, now: 0, text: '00' });
    expect(within(dialog()).getByRole('button', { name: 'Cancel' })).toBeOnTheScreen();
    expect(within(dialog()).getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    // 00–23 and 00–59, zero-padded.
    const hourTexts = within(scrollView('hour'))
      .getAllByText(/^\d\d$/, { includeHiddenElements: true })
      .map((text) => String(text.props.children));
    expect(hourTexts).toHaveLength(24);
    expect(hourTexts[0]).toBe('00');
    expect(hourTexts.at(-1)).toBe('23');
    const minuteTexts = within(scrollView('minute')).getAllByText(/^\d\d$/, {
      includeHiddenElements: true,
    });
    expect(minuteTexts).toHaveLength(60);
    expect(String(minuteTexts.at(-1)?.props.children)).toBe('59');
  });

  it('keeps fixed ends and moves the hour and minute columns independently', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    // 22:00: the hour stops at 23 and the minute at 00; neither wraps or carries.
    await adjust('Hour', 'increment', 3);
    await adjust('Minute', 'decrement', 2);
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '23' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '00' });
    await adjust('Minute', 'increment');
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '23' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '01' });
    // Flinging past the last minute stops at 59 and leaves the hour alone.
    await fling('minute', 59, 72);
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '59' });
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '23' });
    await fling('hour', 0, -4);
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '00' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '59' });
    // The overscrolled hour wheel is snapped back to 00 first; Done commits once it rests.
    await pressDone();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start 00:59' })).toBeOnTheScreen(),
    );
  });

  it('opens each field centred on its exact saved value', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 8, 1323, 461)',
    );
    const [id] = await seededIds();
    await renderWith(<ScheduleEditorScreen windowId={id ?? -1} onDone={onDone} />);
    expect(screen.getByRole('button', { name: 'Start 22:03' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'End 07:41' })).toBeOnTheScreen();
    await openPicker('Start');
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '22' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '03' });
    expect(scrollView('hour').props.contentOffset).toEqual({ x: 0, y: 22 * ROW });
    expect(scrollView('minute').props.contentOffset).toEqual({ x: 0, y: 3 * ROW });
    // Both columns share the row height used for snapping.
    expect(scrollView('hour').props.snapToInterval).toBe(ROW);
    expect(scrollView('minute').props.snapToInterval).toBe(ROW);
    await pressCancel();
    await openPicker('End');
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '07' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '41' });
    expect(scrollView('hour').props.contentOffset).toEqual({ x: 0, y: 7 * ROW });
    expect(scrollView('minute').props.contentOffset).toEqual({ x: 0, y: 41 * ROW });
  });

  it('edits a value that is not a multiple of five and saves only on Save', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (0, 8, 1323, 461)',
    );
    const [id] = await seededIds();
    await renderWith(<ScheduleEditorScreen windowId={id ?? -1} onDone={onDone} />);
    await pickTime('Start', 22, 17);
    expect(screen.getByRole('button', { name: 'Start 22:17' })).toBeOnTheScreen();
    expect(await rows()).toEqual([{ enabled: 0, mask: 8, s: 1323, e: 461 }]);
    expect(onDone).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    });
    // Weekday, enabled state and the other field are kept.
    expect(await rows()).toEqual([{ enabled: 0, mask: 8, s: 22 * 60 + 17, e: 461 }]);
    expect(onDone).toHaveBeenCalled();
  });

  it('discards the temporary selection on Cancel, Android Back and the escape gesture', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    const focusSpy = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await openPicker('Start');
    await fling('hour', 5);
    await pressCancel();
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();
    // Focus returns to the row that opened the dialog.
    await waitFor(() => expect(focusSpy).toHaveBeenCalledWith(expect.anything(), 'focus'));

    // Reopening starts again from the draft, not from the discarded selection.
    await openPicker('Start');
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '22' });
    await fling('minute', 30);
    await act(async () => {
      fireEvent(dialog(), 'requestClose');
    });
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();

    await openPicker('End');
    await fling('hour', 9);
    await act(async () => {
      fireEvent(dialog(), 'accessibilityEscape');
    });
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'End 07:00' })).toBeOnTheScreen();
    // The editor stays open and nothing was written.
    expect(onDone).not.toHaveBeenCalled();
    expect(await rows()).toEqual([]);

    // After Done, the next opening starts from the new draft value.
    await pickTime('End', 8, 20);
    await openPicker('End');
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '08' });
    expect(wheel('Minute')).toHaveAccessibilityValue({ text: '20' });
  });

  it('commits a drag released without momentum only once the wheel rests', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    const hour = scrollView('hour');
    await act(async () => {
      fireEvent(hour, 'touchStart');
      fireEvent(hour, 'scrollBeginDrag', scrollEvent(22 * ROW));
      fireEvent.scroll(hour, scrollEvent(10 * ROW + 20));
    });
    expect(wheel('Hour')).toHaveAccessibilityValue({ text: '10' });
    // A quick Done while the finger still holds the wheel must not commit 22 or 10.
    await pressDone();
    expect(screen.getByTestId('time-wheel-dialog')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.scroll(hour, scrollEvent(5 * ROW));
      fireEvent(hour, 'touchCancel');
      fireEvent(hour, 'scrollEndDrag', scrollEvent(5 * ROW));
    });
    // No momentum events follow; the wheel counts as settled after a quiet period.
    expect(screen.getByTestId('time-wheel-dialog')).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start 05:00' })).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
  });

  /**
   * Android: the JavaScript touch is cancelled when the scroll view takes over the drag, and if the
   * system then cancels the gesture (notification shade), no end-drag event follows either.
   */
  async function interruptedAndroidDrag(column: 'hour' | 'minute', from: number, to: number) {
    jest.replaceProperty(Platform, 'OS', 'android');
    const view = scrollView(column);
    await act(async () => {
      fireEvent(view, 'touchStart');
      fireEvent(view, 'touchCancel');
      fireEvent(view, 'scrollBeginDrag', scrollEvent(from));
      fireEvent.scroll(view, scrollEvent(to));
    });
    return view;
  }

  it('commits on Done after an Android drag that ended without any event', async () => {
    // M7.4 review: Done stalled after the notification shade interrupted a drag.
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    await interruptedAndroidDrag('hour', 22 * ROW, 5 * ROW + 10);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 4 * WHEEL_QUIET_MS));
    });
    await pressDone();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start 05:00' })).toBeOnTheScreen(),
    );
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
  });

  it('settles a wheel touched again after an interrupted Android drag', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('End');
    const minute = await interruptedAndroidDrag('minute', 0, 8 * ROW);
    // A tap on the same wheel is a new gesture; the old drag no longer holds it.
    await act(async () => {
      fireEvent(minute, 'touchStart');
      fireEvent(minute, 'touchEnd');
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2 * WHEEL_QUIET_MS));
    });
    // Settled before Done: Done commits at once.
    await pressDone();
    expect(screen.getByRole('button', { name: 'End 07:08' })).toBeOnTheScreen();
  });

  it('keeps waiting for a fling after Done on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('End');
    const minute = scrollView('minute');
    await act(async () => {
      fireEvent(minute, 'touchStart');
      fireEvent(minute, 'touchCancel');
      fireEvent(minute, 'scrollBeginDrag', scrollEvent(0));
      fireEvent(minute, 'scrollEndDrag', scrollEvent(2 * ROW));
      fireEvent(minute, 'momentumScrollBegin', scrollEvent(2 * ROW));
      fireEvent.scroll(minute, scrollEvent(6 * ROW + 20));
    });
    await pressDone();
    expect(dialog()).toBeOnTheScreen();
    await act(async () => {
      fireEvent(minute, 'momentumScrollEnd', scrollEvent(14 * ROW));
    });
    expect(screen.getByRole('button', { name: 'End 07:14' })).toBeOnTheScreen();
  });

  it('keeps a drag active after the touch cancellation that starts it', async () => {
    // React Native cancels the JavaScript touch just before it reports the start of a drag. Done
    // pressed with a second finger (possible on iOS) waits until the drag ends.
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    const hour = scrollView('hour');
    await act(async () => {
      fireEvent(hour, 'touchStart');
      fireEvent(hour, 'touchCancel');
      fireEvent(hour, 'scrollBeginDrag', scrollEvent(22 * ROW));
      fireEvent.scroll(hour, scrollEvent(10 * ROW + 20));
    });
    await pressDone();
    // The finger still holds the wheel: nothing is committed while it rests there.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 4 * WHEEL_QUIET_MS));
    });
    expect(dialog()).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent(hour, 'scrollEndDrag', scrollEvent(9 * ROW));
    });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start 09:00' })).toBeOnTheScreen(),
    );
  });

  it('keeps the selection when a rotation switches to the short scrolling layout', async () => {
    // M7.4 review: the short layout remounted the wheels at their opening values, so the wheel
    // showed 00 while its accessibility value and Done used 02.
    const window = Dimensions.get('window');
    const screenSize = Dimensions.get('screen');
    const resize = async (height: number) => {
      await act(async () => {
        Dimensions.set({ window: { ...window, height }, screen: { ...screenSize, height } });
      });
    };
    try {
      await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
      await openPicker('End');
      await fling('minute', 2);
      const hour = scrollView('hour');
      const minute = scrollView('minute');
      const outer = screen.getByTestId('time-wheel-dialog-scroll');
      expect(outer.props.scrollEnabled).toBe(false);

      await resize(200);
      expect(screen.getByTestId('time-wheel-dialog-scroll').props.scrollEnabled).toBe(true);
      // The same wheels stay mounted, so their scroll position (the visible value) is kept.
      expect(scrollView('hour')).toBe(hour);
      expect(scrollView('minute')).toBe(minute);
      expect(wheel('Minute')).toHaveAccessibilityValue({ text: '02' });

      await resize(window.height);
      expect(screen.getByTestId('time-wheel-dialog-scroll').props.scrollEnabled).toBe(false);
      expect(scrollView('minute')).toBe(minute);
      await pressDone();
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'End 07:02' })).toBeOnTheScreen(),
      );
    } finally {
      Dimensions.set({ window, screen: screenSize });
    }
  });

  it('commits the value where a fling stops, not where Done was tapped', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('End');
    const minute = scrollView('minute');
    await act(async () => {
      fireEvent(minute, 'touchStart');
      fireEvent(minute, 'scrollBeginDrag', scrollEvent(0));
      fireEvent.scroll(minute, scrollEvent(2 * ROW + 10));
      fireEvent(minute, 'touchEnd');
      fireEvent(minute, 'scrollEndDrag', scrollEvent(2 * ROW + 10));
      fireEvent(minute, 'momentumScrollBegin', scrollEvent(2 * ROW + 10));
      fireEvent.scroll(minute, scrollEvent(9 * ROW));
    });
    await pressDone();
    expect(screen.getByRole('button', { name: 'End 07:00' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.scroll(minute, scrollEvent(17 * ROW + 30));
      fireEvent.scroll(minute, scrollEvent(18 * ROW));
      fireEvent(minute, 'momentumScrollEnd', scrollEvent(18 * ROW));
    });
    expect(screen.getByRole('button', { name: 'End 07:18' })).toBeOnTheScreen();
    expect(screen.queryByTestId('time-wheel-dialog')).not.toBeOnTheScreen();
  });

  it('does not stop a fling when scroll events pause during momentum', async () => {
    // Device finding: a busy JavaScript thread delayed scroll events during a fling; the quiet
    // timer then snapped the wheel back to an outdated offset. Momentum now waits for its end.
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    const minute = scrollView('minute');
    await act(async () => {
      fireEvent(minute, 'scrollBeginDrag', scrollEvent(0));
      fireEvent(minute, 'scrollEndDrag', scrollEvent(3 * ROW));
      fireEvent(minute, 'momentumScrollBegin', scrollEvent(3 * ROW));
      fireEvent.scroll(minute, scrollEvent(6 * ROW + 25));
    });
    await pressDone();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 4 * WHEEL_QUIET_MS));
    });
    expect(screen.getByTestId('time-wheel-dialog')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start 22:00' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent(minute, 'momentumScrollEnd', scrollEvent(12 * ROW));
    });
    expect(screen.getByRole('button', { name: 'Start 22:12' })).toBeOnTheScreen();
  });

  it('waits for the other wheel too before Done commits', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    await openPicker('Start');
    const hour = scrollView('hour');
    const minute = scrollView('minute');
    await fling('minute', 45);
    await act(async () => {
      fireEvent(hour, 'scrollBeginDrag', scrollEvent(22 * ROW));
      fireEvent(hour, 'scrollEndDrag', scrollEvent(20 * ROW));
      fireEvent(hour, 'momentumScrollBegin', scrollEvent(20 * ROW));
    });
    await pressDone();
    expect(screen.getByTestId('time-wheel-dialog')).toBeOnTheScreen();
    await act(async () => {
      fireEvent(hour, 'momentumScrollEnd', scrollEvent(19 * ROW));
    });
    expect(screen.getByRole('button', { name: 'Start 19:45' })).toBeOnTheScreen();
    expect(minute).not.toBeOnTheScreen();
  });

  it('blocks saving without weekdays or with equal start and end', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
      await act(async () => {
        fireEvent.press(screen.getByRole('checkbox', { name: day }));
      });
    }
    expect(screen.getByText('Choose at least one day.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add blocked time' })).toBeDisabled();
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox', { name: 'Sunday' }));
    });
    expect(screen.getByRole('button', { name: 'Add blocked time' })).toBeEnabled();
    // 22:00 → 07:00: set the end to 22:00 as well.
    await pickTime('End', 22, 0);
    expect(screen.getByText(/Start and end must differ/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add blocked time' })).toBeDisabled();
    expect(await rows()).toEqual([]);
  });

  it('edits and deletes an existing period, showing overlaps', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 31, 1320, 420), (1, 31, 1320, 420)',
    );
    const [firstId] = await seededIds();
    if (firstId === undefined) {
      throw new Error('expected ids');
    }
    await renderWith(<ScheduleEditorScreen windowId={firstId} onDone={onDone} />);
    expect(screen.getByText(/Overlaps with Weekdays · 22:00–07:00 \(next day\)/)).toBeOnTheScreen();
    await act(async () => {
      fireEvent(
        screen.getByRole('switch', { name: 'Use this blocked time' }),
        'valueChange',
        false,
      );
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    });
    expect((await rows())[0]).toMatchObject({ enabled: 0 });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Delete blocked time' }));
    });
    await pressAlertButton('Delete');
    expect(await rows()).toHaveLength(1);
  });

  it('updates the overnight note and overlaps from picked times', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 8, 960, 1020), (1, 8, 1020, 1080)',
    );
    const [first] = await seededIds();
    await renderWith(<ScheduleEditorScreen windowId={first ?? -1} onDone={onDone} />);
    expect(screen.queryByText(/Overlaps with/)).not.toBeOnTheScreen();
    expect(screen.getByText(/until just before the end time/)).toBeOnTheScreen();
    await pickTime('End', 17, 30);
    expect(screen.getByText(/Overlaps with Thu · 17:00–18:00/)).toBeOnTheScreen();
    await pickTime('End', 15, 0);
    expect(screen.getByText(/Ends the next day/)).toBeOnTheScreen();
  });

  it('names the saved period, not unsaved edits, when confirming a delete', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 8, 960, 1020), (1, 8, 1020, 1080)',
    );
    const [first] = await seededIds();
    await renderWith(<ScheduleEditorScreen windowId={first ?? -1} onDone={onDone} />);
    await pickTime('Start', 16, 5);
    expect(screen.getByRole('button', { name: 'Start 16:05' })).toBeOnTheScreen();
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Delete blocked time' }));
    });
    expect(alertSpy.mock.calls.at(-1)?.[1]).toBe('Thu · 16:00–17:00');
    await pressAlertButton('Delete');
    expect(await rows()).toMatchObject([{ s: 1020, e: 1080 }]);
  });

  it('reports a period that no longer exists', async () => {
    await renderWith(<ScheduleEditorScreen windowId={999} onDone={onDone} />);
    expect(screen.getByRole('header', { name: 'Blocked time not found' })).toBeOnTheScreen();
  });
});

describe('Usage dashboard', () => {
  it('shows zero usage and the policy status before anything was watched', async () => {
    await renderWith(<UsageScreen focused />);
    expect(screen.getByLabelText('Used: 0 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Daily limit: Off')).toBeOnTheScreen();
    expect(screen.getByLabelText('Remaining: No limit')).toBeOnTheScreen();
    expect(screen.getByText('Watch is available')).toBeOnTheScreen();
    expect(screen.getByText('No blocked times in the next 7 days.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Monday 2026-12-07: 0 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Tuesday 2026-12-01: 0 min')).toBeOnTheScreen();
  });

  it('shows stored usage, limit progress and the policy status', async () => {
    await deps.seed(
      'UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 60',
      "INSERT INTO daily_usage VALUES ('2026-12-07', 900000), ('2026-12-05', 3600000)",
      // Monday 11:30–13:00 (active at 12:00) and Friday 23:00–02:00.
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 1, 690, 780), (1, 16, 1380, 120)',
    );
    await renderWith(<UsageScreen focused />);
    expect(screen.getByLabelText('Used: 15 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Daily limit: 1 h')).toBeOnTheScreen();
    expect(screen.getByLabelText('Remaining: 45 min')).toBeOnTheScreen();
    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 25,
    });
    expect(screen.getByLabelText('Saturday 2026-12-05: 1 h')).toBeOnTheScreen();
    expect(screen.getByText('Watch is blocked')).toBeOnTheScreen();
    expect(
      screen.getByText(/A blocked period is active\. Allowed again today at 13:00\./),
    ).toBeOnTheScreen();
    expect(screen.getByText('Now, until today at 13:00')).toBeOnTheScreen();
    expect(screen.getByText('Fri 23:00 – Sat 02:00')).toBeOnTheScreen();
    expect(screen.queryByText(/not enforced/)).not.toBeOnTheScreen();
  });

  it('draws the week chart against at least an hour', async () => {
    await deps.seed(
      "INSERT INTO daily_usage VALUES ('2026-12-07', 40000), ('2026-12-05', 1800000)",
    );
    await renderWith(<UsageScreen focused />);
    const barHeight = (date: string): unknown =>
      StyleSheet.flatten(screen.getByTestId(`usage-bar-${date}`).props.style).height;
    // 40 s and 30 min of a one-hour scale, not a full bar for the longest day.
    expect(barHeight('2026-12-07')).toBe(`${(40000 / 3600000) * 100}%`);
    expect(barHeight('2026-12-05')).toBe('50%');
    expect(barHeight('2026-12-06')).toBe('0%');
  });

  it('scales the week chart to a day longer than an hour', async () => {
    await deps.seed(
      "INSERT INTO daily_usage VALUES ('2026-12-07', 1800000), ('2026-12-05', 7200000)",
    );
    await renderWith(<UsageScreen focused />);
    const barHeight = (date: string): unknown =>
      StyleSheet.flatten(screen.getByTestId(`usage-bar-${date}`).props.style).height;
    expect(barHeight('2026-12-05')).toBe('100%');
    expect(barHeight('2026-12-07')).toBe('25%');
  });

  it('shows less than a minute left instead of 0 min', async () => {
    await deps.seed(
      'UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 1',
      "INSERT INTO daily_usage VALUES ('2026-12-07', 50000)",
    );
    await renderWith(<UsageScreen focused />);
    expect(screen.getByLabelText('Remaining: less than 1 min')).toBeOnTheScreen();
    expect(
      screen.getByText('Daily limit: Watch closes after less than 1 min more today'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Watch is available')).toBeOnTheScreen();
  });

  it('reports a reached limit with the reset time', async () => {
    await deps.seed(
      'UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 10',
      "INSERT INTO daily_usage VALUES ('2026-12-07', 600000)",
    );
    await renderWith(<UsageScreen focused />);
    expect(screen.getByLabelText('Remaining: 0 min')).toBeOnTheScreen();
    expect(
      screen.getByText(/The daily limit is reached\. Allowed again tomorrow at 00:00\./),
    ).toBeOnTheScreen();
  });

  it('shows a storage error instead of figures', async () => {
    deps.failOpen(true);
    await renderWith(<UsageScreen focused />);
    expect(screen.getByRole('header', { name: 'Settings unavailable' })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Used:/)).not.toBeOnTheScreen();
  });

  it('re-reads usage after local midnight', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    try {
      await renderWith(<UsageScreen focused />);
      expect(screen.getByLabelText('Monday 2026-12-07: 0 min')).toBeOnTheScreen();
      deps.setNow(Date.parse('2026-12-08T00:00:30+09:00'));
      await act(async () => {
        jest.advanceTimersByTime(30_000);
      });
      await act(async () => undefined);
      expect(screen.getByLabelText('Tuesday 2026-12-08: 0 min')).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('touch targets', () => {
  /** The smallest height a control's own style guarantees. */
  function minimumHeight(element: ReturnType<typeof screen.getByRole>): number {
    const style = StyleSheet.flatten(element.props.style) ?? {};
    const sizes = [style.minHeight, style.height].filter(
      (value): value is number => typeof value === 'number',
    );
    return Math.max(0, ...sizes);
  }

  /** The control's label, or its visible text when it has none. */
  function nameOf(element: ReturnType<typeof screen.getByRole>): string {
    const label: unknown = element.props.accessibilityLabel;
    if (typeof label === 'string') {
      return label;
    }
    return within(element)
      .queryAllByText(/./)
      .map((text) => String(text.props.children))
      .join(' ');
  }

  it.each([
    ['Settings', () => <SettingsScreen appVersion="1.0.0" onEditWindow={jest.fn()} />],
    ['the schedule editor', () => <ScheduleEditorScreen windowId={null} onDone={jest.fn()} />],
  ])('%s gives buttons, switches and day chips at least 48 dp', async (_name, element) => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 31, 420, 540)',
    );
    await renderWith(element());
    const controls = [
      // Rows that open the editor fill their 52 dp row instead (checked on the device).
      ...screen.getAllByRole('button').filter((b) => !/^Edit /.test(b.props.accessibilityLabel)),
      ...screen.getAllByRole('switch'),
      ...screen.queryAllByRole('checkbox'),
    ];
    expect(controls.length).toBeGreaterThan(2);
    const tooSmall = controls.filter((control) => minimumHeight(control) < 48).map(nameOf);
    expect(tooSmall).toEqual([]);
  });

  it('gives the time picker rows, buttons and wheels at least 48 dp', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={jest.fn()} />);
    const timeRows = [/^Start /, /^End /].map((name) => screen.getByRole('button', { name }));
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /^Start / }));
    });
    const inDialog = within(screen.getByTestId('time-wheel-dialog'));
    const controls = [
      ...timeRows,
      inDialog.getByRole('button', { name: 'Cancel' }),
      inDialog.getByRole('button', { name: 'Done' }),
    ];
    expect(controls.filter((control) => minimumHeight(control) < 48).map(nameOf)).toEqual([]);
    for (const name of ['Hour', 'Minute']) {
      // Each column shows at least one whole row of at least 48 dp.
      expect(minimumHeight(inDialog.getByRole('adjustable', { name }))).toBeGreaterThanOrEqual(48);
    }
  });
});
