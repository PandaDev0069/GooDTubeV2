import { palettes, resolveScheme } from '@/shared/theme/colors';

describe('resolveScheme', () => {
  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    [null, 'light'],
    [undefined, 'light'],
    ['unspecified', 'light'],
  ] as const)('maps %p to %p', (input, expected) => {
    expect(resolveScheme(input)).toBe(expected);
  });

  it('provides a palette for every resolved scheme', () => {
    expect(palettes[resolveScheme('dark')].background).toBe('#000000');
    expect(palettes[resolveScheme(null)].background).toBe('#ffffff');
  });
});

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

describe('palette contrast (Q02)', () => {
  it.each(['light', 'dark'] as const)(
    '%s text colors reach 4.5:1 on background and surface',
    (scheme) => {
      const palette = palettes[scheme];
      for (const ground of [palette.background, palette.surface]) {
        for (const color of [palette.text, palette.textSecondary, palette.accent, palette.danger]) {
          expect(contrast(color, ground)).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(contrast(palette.onAccent, palette.accent)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
