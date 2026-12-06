import type { ExpoConfig } from 'expo/config';

/**
 * App identifiers below are DEVELOPMENT PLACEHOLDERS pending owner approval
 * (docs/03-development-plan.md, M0). Do not use them for signing or distribution.
 */
const PLACEHOLDER_APP_ID = 'com.placeholder.goodtube';

const config: ExpoConfig = {
  name: 'GooDTube',
  slug: 'goodtube',
  version: '0.1.0',
  orientation: 'default',
  icon: './assets/images/icon.png',
  scheme: 'goodtube',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: PLACEHOLDER_APP_ID,
    supportsTablet: false,
  },
  android: {
    package: PLACEHOLDER_APP_ID,
    // Owner-supplied GooDTube artwork (2026-12-06). The foreground keeps the emblem and wordmark
    // inside the 66 dp safe circle; the background is the artwork's own off-white. No monochrome
    // layer: themed-icon launchers show the full-color icon.
    adaptiveIcon: {
      backgroundColor: '#FDF9FA',
      foregroundImage: './assets/images/android-icon-foreground.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    // Required by @expo/vector-icons (M7.1). No fonts are embedded: the icon font loads at runtime,
    // as in Expo Go.
    'expo-font',
    'expo-asset',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#208AEF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
