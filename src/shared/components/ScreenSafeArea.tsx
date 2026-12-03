import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useIsLandscape } from '@/shared/layout/useIsLandscape';
import { usePalette } from '@/shared/theme/usePalette';

// The navigation header above the screen keeps clear of the top inset itself.
const SIDES: readonly Edge[] = ['right', 'left'];
const SIDES_AND_BOTTOM: readonly Edge[] = ['right', 'bottom', 'left'];

/**
 * Body of a screen shown below a navigation header. Keeps its content clear of the display cutout
 * and system bars at the sides (in landscape the cutout is at a side) and of the bottom system bar.
 * The insets are the whole window's, so a tab screen leaves the bottom to the tab bar while the
 * tab bar is shown (portrait).
 */
export function ScreenSafeArea({
  tabScreen,
  children,
}: {
  readonly tabScreen: boolean;
  readonly children: ReactNode;
}) {
  const palette = usePalette();
  const landscape = useIsLandscape();
  const tabBarShown = tabScreen && !landscape;
  return (
    <SafeAreaView
      edges={tabBarShown ? SIDES : SIDES_AND_BOTTOM}
      style={[styles.fill, { backgroundColor: palette.background }]}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
