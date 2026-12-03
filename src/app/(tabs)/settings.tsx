import Constants from 'expo-constants';
import { router } from 'expo-router';

import { SiteDataSection } from '@/features/browser/components/SiteDataSection';
import { SettingsScreen } from '@/features/settings/components/SettingsScreen';
import { ScreenSafeArea } from '@/shared/components/ScreenSafeArea';

export default function SettingsRoute() {
  return (
    <ScreenSafeArea tabScreen>
      <SettingsScreen
        appVersion={Constants.expoConfig?.version ?? ''}
        extraSections={<SiteDataSection />}
        onEditWindow={(id) =>
          router.push({
            pathname: '/schedule-editor',
            params: id === null ? {} : { id: String(id) },
          })
        }
      />
    </ScreenSafeArea>
  );
}
