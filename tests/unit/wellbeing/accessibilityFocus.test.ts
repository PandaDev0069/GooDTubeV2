import { AccessibilityInfo, Platform } from 'react-native';

import { moveAccessibilityFocus } from '@/features/settings/components/accessibilityFocus';

type Target = Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0];

describe('moveAccessibilityFocus', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const target = {} as Target;

  it('sends a hover-enter event on Android, which TalkBack follows', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const spy = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockClear();
    moveAccessibilityFocus(target);
    expect(spy).toHaveBeenCalledWith(target, 'viewHoverEnter');
  });

  it('sends a focus event on iOS', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const spy = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockClear();
    moveAccessibilityFocus(target);
    expect(spy).toHaveBeenCalledWith(target, 'focus');
  });

  it('does nothing without a target', () => {
    const spy = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockClear();
    moveAccessibilityFocus(null);
    expect(spy).not.toHaveBeenCalled();
  });
});
