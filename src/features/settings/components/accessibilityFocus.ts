import { AccessibilityInfo, Platform } from 'react-native';

type FocusTarget = Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0];

/**
 * Moves screen-reader focus to a view. On Android, React Native turns `focus` into a view-focused
 * event, which TalkBack ignores for views that cannot take keyboard focus; a hover-enter event is
 * what TalkBack follows (verified on the emulator, M7.4). iOS uses `focus`.
 */
export function moveAccessibilityFocus(target: FocusTarget | null): void {
  if (target === null) {
    return;
  }
  AccessibilityInfo.sendAccessibilityEvent(
    target,
    Platform.OS === 'android' ? 'viewHoverEnter' : 'focus',
  );
}
