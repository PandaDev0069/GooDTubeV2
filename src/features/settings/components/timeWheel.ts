import { size, space, type } from '@/shared/theme/tokens';

/**
 * Layout and offset arithmetic of the blocked-time wheel picker (M7.4). Pure functions, so the
 * dialog, its snapping and its tests share one definition of the row height.
 */

export const HOUR_COUNT = 24;
export const MINUTE_COUNT = 60;

/** Odd numbers of visible rows, most first: the selected row plus neighbours above and below. */
const ROW_CHOICES = [5, 3, 1] as const;
export type VisibleRows = (typeof ROW_CHOICES)[number];

/** Vertical layout constants of the dialog, used by its styles and by `wheelLayout`. */
export const dialogMetrics = {
  /** Gap between the screen's safe area and the dialog card. */
  outerPadding: space.lg,
  /** Padding inside the card. */
  cardPadding: space.lg,
  titleGap: space.md,
  labelGap: space.xs,
  buttonsGap: space.md,
  /** Room left for rounding of scaled text, so the buttons never end up just off screen. */
  slack: space.sm,
} as const;

/**
 * Height of one wheel row in dp: the scaled value text plus padding, at least the touch target.
 * A whole number, so snap offsets (multiples of it) land on the same pixels as the layout.
 */
export function wheelRowHeight(fontScale: number): number {
  const scale = Math.max(1, fontScale);
  return Math.max(size.touchTarget, Math.ceil(type.title2.lineHeight * scale) + space.lg);
}

/** Height of the dialog without its wheels: card padding, title, column labels and buttons. */
export function dialogChromeHeight(fontScale: number): number {
  const scale = Math.max(1, fontScale);
  const m = dialogMetrics;
  const title = Math.ceil(type.headline.lineHeight * scale) + m.titleGap;
  const labels = Math.ceil(type.footnote.lineHeight * scale) + m.labelGap;
  const buttons =
    Math.max(size.touchTarget, Math.ceil(type.button.lineHeight * scale)) + m.buttonsGap;
  return 2 * m.cardPadding + title + labels + buttons + m.slack;
}

export interface WheelLayout {
  readonly rowHeight: number;
  readonly visibleRows: VisibleRows;
  /** True when even one row does not fit: the dialog then scrolls so Cancel and Done stay reachable. */
  readonly overflow: boolean;
}

/**
 * Chooses how many rows each wheel shows. `availableHeight` is the window height minus the safe
 * area insets. Large text or a landscape phone shows fewer neighbouring values instead of pushing
 * the buttons off screen.
 */
export function wheelLayout(availableHeight: number, fontScale: number): WheelLayout {
  const rowHeight = wheelRowHeight(fontScale);
  const room = availableHeight - 2 * dialogMetrics.outerPadding - dialogChromeHeight(fontScale);
  const visibleRows = ROW_CHOICES.find((rows) => rows * rowHeight <= room);
  return visibleRows === undefined
    ? { rowHeight, visibleRows: 1, overflow: true }
    : { rowHeight, visibleRows, overflow: false };
}

export function clampIndex(index: number, count: number): number {
  return Math.min(count - 1, Math.max(0, index));
}

/** Scroll offset that centres `index` (the content is padded so index 0 can reach the centre). */
export function offsetForIndex(index: number, rowHeight: number): number {
  return index * rowHeight;
}

/** Value centred at a scroll offset, clamped to the column's fixed endpoints (no wrapping). */
export function indexForOffset(offset: number, rowHeight: number, count: number): number {
  return clampIndex(Math.round(offset / rowHeight), count);
}

/**
 * Whether the offset rests on a row. Android reports offsets converted from whole pixels, so a
 * snapped position can differ from the exact multiple by a fraction of a dp.
 */
export function isAligned(offset: number, rowHeight: number, count: number): boolean {
  const index = indexForOffset(offset, rowHeight, count);
  return Math.abs(offset - offsetForIndex(index, rowHeight)) < 1;
}

export function splitMinuteOfDay(minuteOfDay: number): { hour: number; minute: number } {
  return { hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 };
}

export function joinMinuteOfDay(hour: number, minute: number): number {
  return hour * 60 + minute;
}

export function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
