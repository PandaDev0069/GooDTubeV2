import { useIsFocused } from 'expo-router';

import { UsageScreen } from '@/features/dashboard/components/UsageScreen';

export default function UsageRoute() {
  return <UsageScreen focused={useIsFocused()} />;
}
