import { tabBarHeight } from '@/shared/layout/tabBar';

describe('tabBarHeight (M7.2)', () => {
  it('is 58 dp at the default font size and for smaller fonts', () => {
    expect(tabBarHeight(1)).toBe(58);
    expect(tabBarHeight(0.85)).toBe(58);
  });

  it('grows with a larger system font so the label is not cut off', () => {
    // 28 dp icon box + 2 × 5 dp padding + 16 dp × scale label + 4 dp.
    expect(tabBarHeight(1.3)).toBe(63);
    expect(tabBarHeight(2)).toBe(74);
  });
});
