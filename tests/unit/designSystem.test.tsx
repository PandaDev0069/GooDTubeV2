import { render, screen } from '@testing-library/react-native';
import { Platform, StyleSheet } from 'react-native';

import { AppSwitch } from '@/shared/components/AppSwitch';
import { Icon } from '@/shared/components/Icon';
import { Metric, StatusNote } from '@/shared/components/ui';
import { palettes } from '@/shared/theme/colors';
import { navigationTheme } from '@/shared/theme/navigationTheme';
import { radius, size, space, type } from '@/shared/theme/tokens';

/** WCAG 2.x relative luminance and contrast ratio. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe('design tokens (M7.1)', () => {
  it('uses seven font sizes, each with a line height', () => {
    const roles = Object.values(type);
    expect(new Set(roles.map((role) => role.fontSize))).toEqual(
      new Set([12, 13, 15, 16, 17, 22, 26]),
    );
    for (const role of roles) {
      expect(role.lineHeight).toBeGreaterThan(role.fontSize);
    }
  });

  it('keeps spacing on a 4 dp grid apart from the 2 dp step', () => {
    for (const value of Object.values(space)) {
      expect(value === 2 || value % 4 === 0).toBe(true);
    }
    expect(Object.values(radius)).toEqual([4, 8, 12, 24]);
  });

  it('meets the touch target and tab bar sizes of the authorization', () => {
    expect(size.touchTarget).toBe(48);
    expect(size.tabBar).toBeGreaterThanOrEqual(56);
    expect(size.tabBar).toBeLessThanOrEqual(60);
    expect(size.icon).toBeGreaterThanOrEqual(22);
    expect(size.icon).toBeLessThanOrEqual(24);
  });
});

describe('navigation theme', () => {
  it.each(['light', 'dark'] as const)('takes the %s colors from the palette', (scheme) => {
    const palette = palettes[scheme];
    const theme = navigationTheme(scheme);
    expect(theme.dark).toBe(scheme === 'dark');
    expect(theme.colors).toMatchObject({
      primary: palette.accent,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.separator,
      notification: palette.danger,
    });
  });
});

describe('switch colors', () => {
  it.each(['light', 'dark'] as const)('%s: both tracks stand out from the card', (scheme) => {
    const palette = palettes[scheme];
    expect(contrast(palette.switchTrackOff, palette.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.accent, palette.surface)).toBeGreaterThanOrEqual(3);
    // Android thumbs against their tracks.
    expect(contrast(palette.onAccent, palette.accent)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.switchThumbOff, palette.switchTrackOff)).toBeGreaterThanOrEqual(3);
  });

  it('gives the iOS switch the accent track and nothing behind it', async () => {
    await render(<AppSwitch accessibilityLabel="Example" value onValueChange={() => undefined} />);
    // The iOS host switch (the Jest platform). A background colour would be drawn as a rectangle
    // that, on iOS 26, showed as a grey block below the switch.
    const control = screen.getByRole('switch', { name: 'Example' });
    expect(control.props.onTintColor).toBe(palettes.light.accent);
    expect(control.props.tintColor).toBeUndefined();
    expect(control.props.thumbTintColor).toBeUndefined();
    expect(StyleSheet.flatten(control.props.style)).not.toHaveProperty('backgroundColor');
  });

  it.each([true, false])(
    'gives the Android switch the app tracks and thumbs (on: %s)',
    async (value) => {
      jest.replaceProperty(Platform, 'OS', 'android');
      try {
        await render(
          <AppSwitch accessibilityLabel="Example" value={value} onValueChange={() => undefined} />,
        );
        // The Jest renderer does not treat the Android host switch as a switch role; find it by label.
        const control = screen.getByLabelText('Example');
        expect(control.props.trackTintColor).toBe(
          value ? palettes.light.accent : palettes.light.switchTrackOff,
        );
        expect(control.props.thumbTintColor).toBe(
          value ? palettes.light.onAccent : palettes.light.switchThumbOff,
        );
      } finally {
        jest.restoreAllMocks();
      }
    },
  );
});

describe('shared components', () => {
  it('announces an error note as an alert and a status note as text', async () => {
    await render(
      <>
        <StatusNote error>Could not save.</StatusNote>
        <StatusNote>Saved.</StatusNote>
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save.');
    expect(screen.getByText('Saved.').props.accessibilityRole).toBe('text');
  });

  it('reads a metric as one item', async () => {
    await render(<Metric label="Used" value="5 min" />);
    expect(screen.getByLabelText('Used: 5 min')).toBeOnTheScreen();
  });

  it('keeps icons out of the accessibility tree', async () => {
    await render(<Icon name="settings-outline" color="#000000" />);
    expect(screen.toJSON()).not.toBeNull();
    expect(screen.queryByLabelText(/settings/i)).toBeNull();
  });
});
