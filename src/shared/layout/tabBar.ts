import { size, type } from '@/shared/theme/tokens';

/** The tab item's icon box (28 dp in the library) plus its 5 dp padding above and below. */
const ICON_AND_PADDING = 28 + 2 * 5;

/**
 * Height of the tab bar without the bottom system inset: 58 dp at the default font size, taller
 * when a larger system font makes the label taller, so the label is never cut off.
 */
export function tabBarHeight(fontScale: number): number {
  const label = type.caption.lineHeight * Math.max(1, fontScale);
  return Math.max(size.tabBar, Math.ceil(ICON_AND_PADDING + label + 4));
}
