import { useWindowDimensions } from 'react-native';

/**
 * Whether the window is wider than high. In landscape the tab bar and the browser toolbar are
 * hidden to leave the height to the video, so screens then keep clear of the bottom inset
 * themselves.
 */
export function useIsLandscape(): boolean {
  const { width, height } = useWindowDimensions();
  return width > height;
}
