import { Platform, Switch, type SwitchProps } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

type Props = Omit<SwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

/**
 * The platform switch with the app's colors (M7.1): an accent track while on, a neutral track
 * with at least 3:1 contrast on cards while off. Without them Android draws its default teal.
 * On Android the thumb is `onAccent` while on (white on the light accent would be 2.3:1 in dark
 * mode); iOS keeps its standard white thumb.
 */
export function AppSwitch(props: Props) {
  const palette = usePalette();
  const thumb = props.value === true ? palette.onAccent : palette.switchThumbOff;
  return (
    <Switch
      {...props}
      trackColor={{ false: palette.switchTrackOff, true: palette.accent }}
      thumbColor={Platform.OS === 'android' ? thumb : undefined}
      ios_backgroundColor={palette.switchTrackOff}
    />
  );
}
