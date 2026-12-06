/**
 * Top bar of the mobile website on a watch page, reduced from the structure reported on 2026-12-06
 * on the owner's iPhone (iOS 18.7, Expo Go, signed in) and on the Android emulator (Android 17,
 * Expo Go, signed out). Icons and touch-feedback layers are omitted. The Open App button is added
 * separately because the website inserts it after the page arrives.
 */
export const APP_LINKS = {
  ios: 'vnd.youtube://m.youtube.com/watch?v=vvvvvvvvvv1',
  android:
    'intent://m.youtube.com/watch?v=vvvvvvvvvv1#Intent;scheme=vnd.youtube;package=com.google.android.youtube;end',
} as const;

export type AppLinkPlatform = keyof typeof APP_LINKS;

export const openAppButton = (platform: AppLinkPlatform) => `
  <ytm-button-renderer data-test="open-app">
    <a class="ytSpecButtonShapeNextHost ytSpecButtonShapeNextOutline" aria-label="Open App"
       href="${APP_LINKS[platform]}">
      <div class="ytSpecButtonShapeNextButtonTextContent"><span class="ytAttributedStringHost">Open App</span></div>
    </a>
  </ytm-button-renderer>`;

export const topbar = (openApp: string) => `
  <ytm-mobile-topbar-renderer id="header-bar" class="in sticky-player">
    <header class="mobile-topbar-header">
      <ytm-home-logo data-test="logo">
        <button class="mobile-topbar-header-endpoint" aria-label="YouTube Home"></button>
      </ytm-home-logo>
      <div class="mobile-topbar-header-content non-search-mode" data-test="topbar-content">
        ${openApp}
        <button class="icon-button topbar-button-search-button" aria-label="Search YouTube" data-test="search"></button>
        <button class="ytSpecButtonShapeNextHost" aria-label="More options" data-test="more"></button>
      </div>
    </header>
  </ytm-mobile-topbar-renderer>`;

/** A menu item with the same app link outside the top bar; the rule must not reach it. */
export const menuOpenAppItem = (platform: AppLinkPlatform) => `
  <ytm-menu-item data-test="menu-open-app">
    <ytm-button-renderer><a href="${APP_LINKS[platform]}">Open App</a></ytm-button-renderer>
  </ytm-menu-item>`;

/** Top-bar buttons that open another Android app; they are not the YouTube Open App button. */
export const otherAppButtons = `
  <ytm-button-renderer data-test="other-app">
    <a href="intent://example.com/watch?v=1#Intent;scheme=https;package=com.example.other;end">Other app</a>
  </ytm-button-renderer>
  <ytm-button-renderer data-test="other-app-scheme">
    <a href="intent:#Intent;package=com.example.other;end">Other app</a>
  </ytm-button-renderer>`;

/** An ordinary top-bar button with a website link (for example a sign-in button). */
export const topbarWebButton = `
  <ytm-button-renderer data-test="web-button"><a href="https://m.youtube.com/signin">Sign in</a></ytm-button-renderer>`;
