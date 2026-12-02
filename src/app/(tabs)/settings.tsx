import Constants from 'expo-constants';
import { router } from 'expo-router';

import { SettingsScreen } from '@/features/settings/components/SettingsScreen';

export default function SettingsRoute() {
  return (
    <SettingsScreen
      appVersion={Constants.expoConfig?.version ?? ''}
      onEditWindow={(id) =>
        router.push({
          pathname: '/schedule-editor',
          params: id === null ? {} : { id: String(id) },
        })
      }
    />
  );
}
