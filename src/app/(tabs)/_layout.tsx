import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWatchAllowed } from '@/features/wellbeing/components/WatchGate';
import { Icon, type IconName } from '@/shared/components/Icon';
import { tabBarHeight } from '@/shared/layout/tabBar';
import { useIsLandscape } from '@/shared/layout/useIsLandscape';
import { type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

const TAB_ICONS: Readonly<Record<string, IconName>> = {
  index: 'play-circle-outline',
  usage: 'bar-chart-outline',
  settings: 'settings-outline',
};

/**
 * The only native navigation (M7.2): Watch, Usage and Settings, each an outline icon over a small
 * label. There is no native browser toolbar; the website's own logo and navigation lead home, and
 * Android back and iOS back gestures go back in the page history.
 * - Screens stay mounted after their first visit (`lazy`, no `popToTopOnBlur`), so the WebView is
 *   never remounted by switching tabs.
 * - In landscape the bar is hidden only over the browser on Watch, leaving the height to the
 *   video. It stays on Usage and Settings and over the blocked screen, so Usage and Settings remain
 *   reachable in either orientation. Website full screen covers the whole window, tab bar included.
 * - Android back on Usage or Settings returns to Watch (`backBehavior: 'firstRoute'`).
 */
export default function TabsLayout() {
  const palette = usePalette();
  const landscape = useIsLandscape();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const watchAllowed = useWatchAllowed();
  const immersive = landscape && watchAllowed;
  const barStyle = {
    height: tabBarHeight(fontScale) + insets.bottom,
    backgroundColor: palette.background,
    borderTopColor: palette.separator,
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 0,
    shadowOpacity: 0,
  };
  return (
    <Tabs
      backBehavior="firstRoute"
      screenOptions={({ route }) => ({
        lazy: true,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarStyle: immersive && route.name === 'index' ? { display: 'none' } : barStyle,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { ...type.caption, fontWeight: '500' },
        tabBarItemStyle: { justifyContent: 'center' },
        tabBarIcon: ({ focused }) => {
          const name = TAB_ICONS[route.name];
          return name === undefined ? null : (
            <Icon name={name} color={focused ? palette.accent : palette.textSecondary} />
          );
        },
        headerStyle: { backgroundColor: palette.background },
        headerTintColor: palette.text,
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Watch', headerShown: false }} />
      <Tabs.Screen name="usage" options={{ title: 'Usage' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
