export type ColorSchemeName = 'light' | 'dark';

export interface Palette {
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly textSecondary: string;
}

export const palettes: Readonly<Record<ColorSchemeName, Palette>> = {
  light: {
    background: '#ffffff',
    surface: '#F0F0F3',
    text: '#000000',
    textSecondary: '#60646C',
  },
  dark: {
    background: '#000000',
    surface: '#212225',
    text: '#ffffff',
    textSecondary: '#B0B4BA',
  },
};

/** Maps the platform scheme (which may be null/unspecified) to a supported palette. */
export function resolveScheme(scheme: string | null | undefined): ColorSchemeName {
  return scheme === 'dark' ? 'dark' : 'light';
}
