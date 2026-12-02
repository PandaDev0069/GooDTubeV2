import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions } from 'react-native';

import { usePalette } from '@/shared/theme/usePalette';

/**
 * Primary sections: Watch, Usage, Settings (M4.3).
 * - Screens stay mounted after their first visit (`lazy`, no `popToTopOnBlur`), so the WebView is
 *   never remounted by switching tabs.
 * - In landscape the tab bar is hidden to leave the height to the video; website full screen on
 *   Android covers the whole window anyway.
 * - Android back on Usage or Settings returns to Watch (`backBehavior: 'firstRoute'`).
 */
export default function TabsLayout() {
  const palette = usePalette();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  return (
    <Tabs
      backBehavior="firstRoute"
      screenOptions={{
        lazy: true,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarStyle: landscape
          ? { display: 'none' }
          : { backgroundColor: palette.background, borderTopColor: palette.surface },
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 15, fontWeight: '600' },
        tabBarLabelPosition: 'beside-icon',
        headerStyle: { backgroundColor: palette.background },
        headerTintColor: palette.text,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Watch', headerShown: false }} />
      <Tabs.Screen name="usage" options={{ title: 'Usage' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
