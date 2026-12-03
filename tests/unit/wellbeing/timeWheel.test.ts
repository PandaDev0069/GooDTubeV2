import {
  clampIndex,
  dialogChromeHeight,
  HOUR_COUNT,
  indexForOffset,
  isAligned,
  joinMinuteOfDay,
  MINUTE_COUNT,
  offsetForIndex,
  splitMinuteOfDay,
  twoDigits,
  wheelLayout,
  wheelRowHeight,
} from '@/features/settings/components/timeWheel';

describe('time wheel arithmetic', () => {
  it('uses whole-dp rows of at least 48 dp that grow with the text size', () => {
    expect(wheelRowHeight(1)).toBe(48);
    expect(wheelRowHeight(0.85)).toBe(48);
    expect(wheelRowHeight(1.3)).toBe(53);
    expect(wheelRowHeight(2)).toBe(72);
    for (const scale of [1, 1.15, 1.3, 1.5, 1.8, 2]) {
      expect(Number.isInteger(wheelRowHeight(scale))).toBe(true);
    }
  });

  it('maps offsets to values with fixed ends and no wrap-around', () => {
    const row = wheelRowHeight(1);
    expect(offsetForIndex(22, row)).toBe(22 * row);
    expect(indexForOffset(22 * row, row, HOUR_COUNT)).toBe(22);
    expect(indexForOffset(3 * row + row / 2 - 1, row, MINUTE_COUNT)).toBe(3);
    expect(indexForOffset(3 * row + row / 2 + 1, row, MINUTE_COUNT)).toBe(4);
    // Overscroll past either end stays at the end value.
    expect(indexForOffset(-3 * row, row, HOUR_COUNT)).toBe(0);
    expect(indexForOffset(40 * row, row, HOUR_COUNT)).toBe(23);
    expect(indexForOffset(70 * row, row, MINUTE_COUNT)).toBe(59);
    expect(clampIndex(24, HOUR_COUNT)).toBe(23);
    expect(clampIndex(-1, MINUTE_COUNT)).toBe(0);
  });

  it('treats an offset as resting only within 1 dp of a row', () => {
    const row = wheelRowHeight(2);
    expect(isAligned(5 * row, row, MINUTE_COUNT)).toBe(true);
    expect(isAligned(5 * row + 0.4, row, MINUTE_COUNT)).toBe(true);
    expect(isAligned(5 * row - 0.7, row, MINUTE_COUNT)).toBe(true);
    expect(isAligned(5 * row + 10, row, MINUTE_COUNT)).toBe(false);
    expect(isAligned(-20, row, MINUTE_COUNT)).toBe(false);
    expect(isAligned(60 * row, row, MINUTE_COUNT)).toBe(false);
  });

  it('splits and joins minutes of the day in 24-hour form', () => {
    expect(splitMinuteOfDay(22 * 60 + 3)).toEqual({ hour: 22, minute: 3 });
    expect(splitMinuteOfDay(0)).toEqual({ hour: 0, minute: 0 });
    expect(splitMinuteOfDay(1439)).toEqual({ hour: 23, minute: 59 });
    expect(joinMinuteOfDay(7, 41)).toBe(461);
    expect(twoDigits(3)).toBe('03');
    expect(twoDigits(23)).toBe('23');
  });

  it('shows five rows on a portrait phone at default text size', () => {
    expect(wheelLayout(860, 1)).toEqual({ rowHeight: 48, visibleRows: 5, overflow: false });
  });

  it('shows fewer neighbouring values when height is tight, keeping the buttons on screen', () => {
    // Landscape phone, about 410 dp high minus the system bars.
    const landscape = wheelLayout(370, 1);
    expect(landscape.visibleRows).toBe(3);
    const large = wheelLayout(370, 2);
    expect(large.visibleRows).toBe(1);
    expect(large.overflow).toBe(false);
    for (const [height, scale] of [
      [370, 1],
      [370, 2],
      [860, 2],
      [600, 1.5],
    ] as const) {
      const layout = wheelLayout(height, scale);
      const needed = 32 + dialogChromeHeight(scale) + layout.visibleRows * layout.rowHeight;
      expect(needed).toBeLessThanOrEqual(height);
    }
  });

  it('scrolls the dialog instead of hiding the buttons when even one row does not fit', () => {
    expect(wheelLayout(200, 2)).toEqual({ rowHeight: 72, visibleRows: 1, overflow: true });
  });
});
