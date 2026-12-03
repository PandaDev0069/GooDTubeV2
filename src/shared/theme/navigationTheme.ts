import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

import { palettes, type ColorSchemeName } from './colors';

/**
 * React Navigation theme from the app palette, so navigator headers, the tab bar and the stack
 * background use the same colors as the screens. Fonts stay the library's system-font defaults.
 */
export function navigationTheme(scheme: ColorSchemeName): Theme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = palettes[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.separator,
      notification: palette.danger,
    },
  };
}
