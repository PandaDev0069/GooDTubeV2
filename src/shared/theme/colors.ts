export type ColorSchemeName = 'light' | 'dark';

export interface Palette {
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly textSecondary: string;
  /** Interactive elements and the page-load progress bar. */
  readonly accent: string;
  /** Text on an accent background. */
  readonly onAccent: string;
  /** Destructive actions and errors. */
  readonly danger: string;
}

export const palettes: Readonly<Record<ColorSchemeName, Palette>> = {
  light: {
    background: '#ffffff',
    surface: '#F0F0F3',
    text: '#000000',
    textSecondary: '#60646C',
    accent: '#0B6BCB',
    onAccent: '#ffffff',
    danger: '#CE2C31',
  },
  dark: {
    background: '#000000',
    surface: '#212225',
    text: '#ffffff',
    textSecondary: '#B0B4BA',
    accent: '#5EB1FF',
    onAccent: '#000000',
    danger: '#FF9592',
  },
};

/** Maps the platform scheme (which may be null/unspecified) to a supported palette. */
export function resolveScheme(scheme: string | null | undefined): ColorSchemeName {
  return scheme === 'dark' ? 'dark' : 'light';
}
