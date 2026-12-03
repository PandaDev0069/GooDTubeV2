import { useIsFocused } from 'expo-router';

import { UsageScreen } from '@/features/dashboard/components/UsageScreen';
import { ScreenSafeArea } from '@/shared/components/ScreenSafeArea';

export default function UsageRoute() {
  return (
    <ScreenSafeArea tabScreen>
      <UsageScreen focused={useIsFocused()} />
    </ScreenSafeArea>
  );
}
