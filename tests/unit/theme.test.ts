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
