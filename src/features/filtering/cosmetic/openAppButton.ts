/**
 * Cosmetic rule (ADR-052): hides the website's "Open App" button in the top bar of regular watch
 * pages, on iOS and Android. Inside the app the button cannot open the YouTube app (the navigation
 * policy never opens app schemes), so it is dead clutter.
 *
 * Observed 2026-12-06, signed in on the owner's iPhone (iOS 18.7, Expo Go) and signed out on the
 * Android emulator (Android 17, WebView 145, Expo Go): the button is a `ytm-button-renderer` in the
 * top bar's right-hand area whose link opens the YouTube app: `vnd.youtube://…` on iOS and
 * `intent://m.youtube.com/watch…` on Android. It appears a few seconds after the page arrives. The selectors are structural and
 * language-independent (no button text); the logo, Search and More options never match them.
 *
 * The page script marks `<html>` with `WATCH_ATTRIBUTE` while the route is a watch page, so the
 * rule follows navigation between videos and never applies to other pages.
 */
export const WATCH_ATTRIBUTE = 'data-goodtube-watch';

/** The route of regular video pages; Shorts and other routes are never marked. */
export const WATCH_PATH = '/watch';

/**
 * Link prefixes of the button. iOS: the YouTube app scheme `vnd.youtube:`. Android: only the
 * observed YouTube watch link, `intent://m.youtube.com/watch…`, never `intent:` in general, so a
 * button that opens another app stays visible.
 */
export const APP_LINK_PREFIXES = ['vnd.youtube:', 'intent://m.youtube.com/watch'] as const;

export const OPEN_APP_BUTTON_SELECTORS = APP_LINK_PREFIXES.map(
  (prefix) =>
    `ytm-mobile-topbar-renderer .mobile-topbar-header-content > ytm-button-renderer:has(> a[href^="${prefix}"])`,
);

export function openAppButtonStylesheet(): string {
  const selectors = OPEN_APP_BUTTON_SELECTORS.map((s) => `html[${WATCH_ATTRIBUTE}] ${s}`);
  return `${selectors.join(',\n')} { display: none !important; }`;
}
