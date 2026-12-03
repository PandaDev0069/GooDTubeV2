import { useWindowDimensions } from 'react-native';

/**
 * Whether the window is wider than high. On Watch in landscape the tab bar is hidden to leave the
 * height to the video, so the browser then keeps clear of the bottom inset itself.
 */
export function useIsLandscape(): boolean {
  const { width, height } = useWindowDimensions();
  return width > height;
}
