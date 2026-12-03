import { readFileSync } from 'node:fs';
import path from 'node:path';

import { AUTH_HOSTS } from '@/features/browser/navigation/urlPolicy';

const MODULE_SOURCE = path.resolve(
  __dirname,
  '../../../modules/webview-guard/android/src/main/java/expo/modules/goodtubewebviewguard/WebViewGuardModule.kt',
);

describe('Android background guard (M6.3)', () => {
  it('keeps exactly the sign-in hosts of the navigation policy', () => {
    const source = readFileSync(MODULE_SOURCE, 'utf8');
    const match = /val SIGN_IN_HOSTS = setOf\(([^)]*)\)/.exec(source);
    expect(match).not.toBeNull();
    const hosts = [...(match?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect([...hosts].sort()).toEqual([...AUTH_HOSTS].sort());
  });
});
