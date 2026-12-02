import { Alert } from 'react-native';

/** Asks the user whether to leave the app for `host`. Resolves true only on explicit consent. */
export type ConfirmExternalOpen = (host: string) => Promise<boolean>;

/** Opens an already-validated HTTPS URL outside the app (system browser or handling app). */
export type OpenExternalUrl = (url: string) => Promise<void>;

export const confirmWithAlert: ConfirmExternalOpen = (host) =>
  new Promise((resolve) => {
    Alert.alert(
      'Open in your browser?',
      `${host} is outside GooDTube. It opens in your browser, where GooDTube settings do not apply.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Open', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
