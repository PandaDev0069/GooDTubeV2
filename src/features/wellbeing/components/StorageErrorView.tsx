import { Alert, View } from 'react-native';

import { ActionButton, StateMessage } from '@/shared/components/ui';
import type { StorageErrorCode } from '@/storage/storageError';

import { useWellbeing } from '../state/WellbeingProvider';

const MESSAGES: Readonly<Record<StorageErrorCode, string>> = {
  unavailable: 'Local data could not be opened.',
  'schema-too-new': 'Local data was saved by a newer version of GooDTube.',
  'migration-failed': 'Local data could not be upgraded to this version.',
  'invalid-data': 'Local data is damaged.',
  'invalid-input': 'Local data could not be read.',
  'not-found': 'Local data could not be read.',
  'query-failed': 'Local data could not be read.',
};

/**
 * Shown by the Usage and Settings screens when storage cannot be loaded. Retry first; deleting the
 * database is a separate, confirmed step because it removes settings and usage history.
 */
export function StorageErrorView() {
  const errorCode = useWellbeing((state) => state.errorCode);
  const load = useWellbeing((state) => state.load);
  const resetStorage = useWellbeing((state) => state.resetStorage);

  const confirmReset = () => {
    Alert.alert(
      'Delete local data?',
      'This deletes the daily limit, blocked times and usage history on this device. Website sign-in is not affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void resetStorage() },
      ],
    );
  };

  return (
    <StateMessage
      title="Settings unavailable"
      message={`${MESSAGES[errorCode ?? 'unavailable']} Limits cannot be shown or changed until this is fixed.`}
    >
      <View>
        <ActionButton label="Try again" onPress={() => void load()} />
        <ActionButton label="Delete local data and start over" destructive onPress={confirmReset} />
      </View>
    </StateMessage>
  );
}
