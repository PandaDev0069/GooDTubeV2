export type ColorSchemeName = 'light' | 'dark';

export interface Palette {
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly textSecondary: string;
  /** Interactive elements, the active tab and the page-load progress bar. */
  readonly accent: string;
  /** Text on an accent background. */
  readonly onAccent: string;
  /** Destructive actions and errors. */
  readonly danger: string;
  /** Hairlines between areas, such as the website and the tab bar (decorative, not text). */
  readonly separator: string;
  /** Switch track while off: at least 3:1 against `surface`, where switches sit. */
  readonly switchTrackOff: string;
  /** Switch thumb while off (on, the thumb is `onAccent` over an `accent` track). */
  readonly switchThumbOff: string;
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
    separator: '#D9D9E0',
    switchTrackOff: '#80838D',
    switchThumbOff: '#ffffff',
  },
  dark: {
    background: '#000000',
    surface: '#212225',
    text: '#ffffff',
    textSecondary: '#B0B4BA',
    accent: '#5EB1FF',
    onAccent: '#000000',
    danger: '#FF9592',
    separator: '#2E3135',
    switchTrackOff: '#777B84',
    switchThumbOff: '#EDEEF0',
  },
};

/** Maps the platform scheme (which may be null/unspecified) to a supported palette. */
export function resolveScheme(scheme: string | null | undefined): ColorSchemeName {
  return scheme === 'dark' ? 'dark' : 'light';
}
