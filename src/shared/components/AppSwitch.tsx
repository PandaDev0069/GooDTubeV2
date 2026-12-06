import { Platform, Switch, type SwitchProps } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

type Props = Omit<SwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

/**
 * The platform switch with the app's colors (M7.1): an accent track while on. Without the colors
 * Android draws its default teal.
 *
 * Android also gets a neutral off track with at least 3:1 contrast on cards, and an `onAccent`
 * thumb while on (white on the light accent would be 2.3:1 in dark mode).
 *
 * iOS keeps its standard off track and white thumb. React Native draws `ios_backgroundColor` as a
 * rounded rectangle behind the switch, and on iOS 26 that rectangle no longer matches the larger
 * switch: it showed as a grey block below each switch (owner, iPhone, 2026-12-06).
 */
export function AppSwitch(props: Props) {
  const palette = usePalette();
  if (Platform.OS !== 'android') {
    return <Switch {...props} trackColor={{ true: palette.accent }} />;
  }
  return (
    <Switch
      {...props}
      trackColor={{ false: palette.switchTrackOff, true: palette.accent }}
      thumbColor={props.value === true ? palette.onAccent : palette.switchThumbOff}
    />
  );
}
