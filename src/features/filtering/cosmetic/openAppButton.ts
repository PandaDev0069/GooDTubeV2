/**
 * iOS-only cosmetic rule (ADR-052): hides the website's "Open App" button in the top bar of regular
 * watch pages. Inside the app the button cannot open the YouTube app, so it is dead clutter.
 *
 * Observed on the owner's iPhone (iOS 18.7, Expo Go, 2026-12-06): the button is a
 * `ytm-button-renderer` in the top bar's right-hand area whose link uses the `vnd.youtube:` app
 * scheme. It appears a few seconds after the page arrives. The selector is structural and
 * language-independent (no button text); the logo, Search and More options never match it.
 *
 * The page script marks `<html>` with `WATCH_ATTRIBUTE` while the route is a watch page, so the
 * rule follows navigation between videos and never applies to other pages.
 */
export const WATCH_ATTRIBUTE = 'data-goodtube-watch';

export const OPEN_APP_BUTTON_SELECTOR =
  'ytm-mobile-topbar-renderer .mobile-topbar-header-content > ytm-button-renderer:has(> a[href^="vnd.youtube:"])';

/** The route of regular video pages; Shorts and other routes are never marked. */
export const WATCH_PATH = '/watch';

export function openAppButtonStylesheet(): string {
  return `html[${WATCH_ATTRIBUTE}] ${OPEN_APP_BUTTON_SELECTOR} { display: none !important; }`;
}
