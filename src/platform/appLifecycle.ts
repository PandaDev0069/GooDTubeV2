import { AppState } from 'react-native';

/**
 * - `active`: in the foreground and receiving input.
 * - `inactive`: visible but interrupted (iOS app switcher, Control Center, an incoming call), or
 *   not yet known at launch.
 * - `background`: not visible (home screen, another app, screen locked).
 */
export type AppLifecycle = 'active' | 'inactive' | 'background';

export interface LifecycleSource {
  current(): AppLifecycle;
  /** Returns an unsubscribe function. */
  subscribe(listener: (lifecycle: AppLifecycle) => void): () => void;
}

export function toAppLifecycle(status: string | null | undefined): AppLifecycle {
  if (status === 'active') {
    return 'active';
  }
  if (status === 'background') {
    return 'background';
  }
  return 'inactive';
}

/** React Native `AppState`. */
export const systemLifecycle: LifecycleSource = {
  current: () => toAppLifecycle(AppState.currentState),
  subscribe: (listener) => {
    const subscription = AppState.addEventListener('change', (status) =>
      listener(toAppLifecycle(status)),
    );
    return () => subscription.remove();
  },
};
