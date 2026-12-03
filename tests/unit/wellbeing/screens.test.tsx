import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert, type AlertButton, Keyboard, StyleSheet } from 'react-native';

import { UsageScreen } from '@/features/dashboard/components/UsageScreen';
import { ScheduleEditorScreen } from '@/features/settings/components/ScheduleEditorScreen';
import { SettingsScreen } from '@/features/settings/components/SettingsScreen';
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

async function renderWith(element: React.ReactElement) {
  await render(<WellbeingProvider deps={deps}>{element}</WellbeingProvider>);
  // The provider opens the database and loads before the screen shows data.
  await waitFor(() =>
    expect(screen.queryByRole('header', { name: /^Loading/ })).not.toBeOnTheScreen(),
  );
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

  it('adds a new overnight period with weekday selection', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    expect(screen.getByText(/Ends the next day/)).toBeOnTheScreen();
    // Default Mon–Fri; add Saturday, remove Monday.
    await act(async () => {
      fireEvent.press(screen.getByRole('checkbox', { name: 'Saturday' }));
      fireEvent.press(screen.getByRole('checkbox', { name: 'Monday' }));
    });
    expect(screen.getByRole('checkbox', { name: 'Saturday' }).props.accessibilityState).toEqual({
      checked: true,
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Start: one hour later' }));
      fireEvent.press(screen.getByRole('button', { name: 'End: 5 minutes earlier' }));
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Add blocked time' }));
    });
    expect(await rows()).toEqual([{ enabled: 1, mask: 0b0111110, s: 23 * 60, e: 6 * 60 + 55 }]);
    expect(onDone).toHaveBeenCalled();
  });

  it('wraps times around midnight', async () => {
    await renderWith(<ScheduleEditorScreen windowId={null} onDone={onDone} />);
    for (let i = 0; i < 2; i += 1) {
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: 'Start: one hour later' }));
      });
    }
    expect(screen.getByLabelText('Start 00:00')).toBeOnTheScreen();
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
    // 22:00 → 07:00: move the end forward 15 hours to 22:00.
    for (let i = 0; i < 15; i += 1) {
      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: 'End: one hour later' }));
      });
    }
    expect(screen.getByText(/Start and end must differ/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add blocked time' })).toBeDisabled();
    expect(await rows()).toEqual([]);
  });

  it('edits and deletes an existing period, showing overlaps', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 31, 1320, 420), (1, 31, 1320, 420)',
    );
    const ids = (await deps.db().getAll('SELECT id FROM blocked_windows ORDER BY id')).map(
      (row) => (row as { id: number }).id,
    );
    const [firstId] = ids;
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

  it('names the saved period, not unsaved edits, when confirming a delete', async () => {
    await deps.seed(
      'INSERT INTO blocked_windows (enabled, weekday_mask, start_minute, end_minute) VALUES (1, 8, 960, 1020), (1, 8, 1020, 1080)',
    );
    const [first] = await deps.db().getAll('SELECT id FROM blocked_windows ORDER BY id');
    await renderWith(
      <ScheduleEditorScreen windowId={(first as { id: number }).id} onDone={onDone} />,
    );
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Start: 5 minutes later' }));
    });
    expect(screen.getByLabelText('Start 16:05')).toBeOnTheScreen();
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
});
