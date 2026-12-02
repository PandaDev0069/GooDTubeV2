import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createProductionDeps } from '@/features/wellbeing/state/productionDeps';
import { WellbeingProvider } from '@/features/wellbeing/state/WellbeingProvider';

export default function RootLayout() {
  const scheme = useColorScheme();
  const [deps] = useState(createProductionDeps);
  return (
    <SafeAreaProvider>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <WellbeingProvider deps={deps}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="schedule-editor" options={{ headerShown: true }} />
          </Stack>
        </WellbeingProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
