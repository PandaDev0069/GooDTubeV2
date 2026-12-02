import { useColorScheme } from 'react-native';

import { palettes, resolveScheme, type Palette } from './colors';

export function usePalette(): Palette {
  return palettes[resolveScheme(useColorScheme())];
}
