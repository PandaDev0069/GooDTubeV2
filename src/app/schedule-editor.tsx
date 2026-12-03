import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ScheduleEditorScreen } from '@/features/settings/components/ScheduleEditorScreen';
import { ScreenSafeArea } from '@/shared/components/ScreenSafeArea';

/** Parses the optional `id` parameter; anything but a positive integer opens a new period. */
function parseId(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d{0,15}$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

/**
 * Returns to the screen that opened the editor. Opened directly by an app link (cold start), there
 * is no previous screen, so Settings, where the editor belongs, replaces it.
 */
function leaveEditor(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/settings');
  }
}

export default function ScheduleEditorRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const windowId = parseId(id);
  return (
    <>
      <Stack.Screen
        options={{ title: windowId === null ? 'Add blocked time' : 'Edit blocked time' }}
      />
      <ScreenSafeArea tabScreen={false}>
        <ScheduleEditorScreen windowId={windowId} onDone={leaveEditor} />
      </ScreenSafeArea>
    </>
  );
}
