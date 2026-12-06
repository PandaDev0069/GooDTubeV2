import type { ExpoConfig } from 'expo/config';

/**
 * Permanent app identifier, approved by the owner on 2026-12-07 (ADR-056). It replaces the
 * development placeholder `com.placeholder.goodtube`; an app with the new identifier installs
 * beside the old test build with its own data.
 */
const APP_ID = 'io.github.pandadev0069.goodtube';

const config: ExpoConfig = {
  name: 'GooDTube',
  slug: 'goodtube',
  version: '1.0.1',
  orientation: 'default',
  icon: './assets/images/icon.png',
  scheme: 'goodtube',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: APP_ID,
    buildNumber: '2',
    supportsTablet: false,
  },
  android: {
    package: APP_ID,
    versionCode: 2,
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
    // Signs release builds with the owner's private upload key from Gradle properties outside the
    // repository; a release build without them fails (ADR-056).
    './plugins/withReleaseSigning.js',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
