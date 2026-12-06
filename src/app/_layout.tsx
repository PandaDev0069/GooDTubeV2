import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createProductionDeps } from '@/features/wellbeing/state/productionDeps';
import { WellbeingProvider } from '@/features/wellbeing/state/WellbeingProvider';
import { resolveScheme } from '@/shared/theme/colors';
import { navigationTheme } from '@/shared/theme/navigationTheme';

export default function RootLayout() {
  const scheme = useColorScheme();
  const [deps] = useState(createProductionDeps);
  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme(resolveScheme(scheme))}>
        <WellbeingProvider deps={deps}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="schedule-editor"
              // The editor opens from Settings. Without a back title iOS shows the group's route
              // name, "(tabs)", next to the back arrow.
              options={{ headerShown: true, headerBackTitle: 'Settings' }}
            />
          </Stack>
        </WellbeingProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
