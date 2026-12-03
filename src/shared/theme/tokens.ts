import type { TextStyle } from 'react-native';

/**
 * Shared layout and type tokens (M7.1). Colors are in `colors.ts`. Every native screen takes its
 * sizes from here, so a change applies everywhere. Fonts are the system fonts (Roboto on Android,
 * San Francisco on iOS); sizes are in dp and scale with the system font size.
 */

/** Spacing scale on a 4 dp grid (plus 2 dp for hairline offsets). */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  /** Bars and tracks. */
  sm: 4,
  /** Fields and small notices. */
  md: 8,
  /** Cards and filled buttons. */
  lg: 12,
  /** Pill-shaped chips and buttons. */
  pill: 24,
} as const;

export const size = {
  /** Minimum touch target (ADR-041). */
  touchTarget: 48,
  /** Settings rows with a switch or a value. */
  listRow: 52,
  /** Icons in the tab bar and other controls. */
  icon: 24,
  /** Tab bar height without the bottom system inset (M7.2: 56–60 dp). */
  tabBar: 58,
} as const;

/**
 * Text roles. Seven sizes: 12, 13, 15, 16, 17, 22, 26. Each role sets its line height so text
 * spacing does not depend on the platform default.
 */
export const type = {
  /** Chart labels, tab labels. */
  caption: { fontSize: 12, lineHeight: 16 },
  /** Section footers, status and error notes under a row. */
  footnote: { fontSize: 13, lineHeight: 18 },
  /** Section titles above cards. */
  sectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  /** Running text. */
  body: { fontSize: 15, lineHeight: 21 },
  /** Row labels and longer messages on full-screen states. */
  callout: { fontSize: 16, lineHeight: 22 },
  /** Text buttons in a card row. */
  action: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  /** Labels of filled buttons. */
  button: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  /** Emphasized values and short titles. */
  headline: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  /** Larger running text (blocked reasons). */
  lead: { fontSize: 17, lineHeight: 23 },
  /** Countdowns, error titles, time values. */
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  /** Screen titles drawn without a navigator header. */
  title1: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>;

/** Opacity of a pressed control. */
export const PRESSED_OPACITY = 0.6;
/** Opacity of a disabled control. */
export const DISABLED_OPACITY = 0.4;
