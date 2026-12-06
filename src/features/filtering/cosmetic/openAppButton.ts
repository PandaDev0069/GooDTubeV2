/**
 * Cosmetic rule (ADR-052): hides the website's "Open App" button in the top bar of regular watch
 * pages, on iOS and Android. Inside the app the button cannot open the YouTube app (the navigation
 * policy never opens app schemes), so it is dead clutter.
 *
 * Observed 2026-12-06, signed in on the owner's iPhone (iOS 18.7, Expo Go) and signed out on the
 * Android emulator (Android 17, WebView 145, Expo Go): the button is a `ytm-button-renderer` in the
 * top bar's right-hand area whose link uses an app scheme, `vnd.youtube:` on iOS and `intent:` on
 * Android. It appears a few seconds after the page arrives. The selectors are structural and
 * language-independent (no button text); the logo, Search and More options never match them.
 *
 * The page script marks `<html>` with `WATCH_ATTRIBUTE` while the route is a watch page, so the
 * rule follows navigation between videos and never applies to other pages.
 */
export const WATCH_ATTRIBUTE = 'data-goodtube-watch';

/** The route of regular video pages; Shorts and other routes are never marked. */
export const WATCH_PATH = '/watch';

/** Link schemes of the button: iOS (`vnd.youtube:`) and Android (`intent:`). */
export const APP_LINK_PREFIXES = ['vnd.youtube:', 'intent:'] as const;

export const OPEN_APP_BUTTON_SELECTORS = APP_LINK_PREFIXES.map(
  (prefix) =>
    `ytm-mobile-topbar-renderer .mobile-topbar-header-content > ytm-button-renderer:has(> a[href^="${prefix}"])`,
);

export function openAppButtonStylesheet(): string {
  const selectors = OPEN_APP_BUTTON_SELECTORS.map((s) => `html[${WATCH_ATTRIBUTE}] ${s}`);
  return `${selectors.join(',\n')} { display: none !important; }`;
}
