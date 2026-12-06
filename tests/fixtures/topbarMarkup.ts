/**
 * Top bar of the mobile website on a watch page, reduced from the structure reported on the owner's
 * iPhone (iOS 18.7, Expo Go, signed in, 2026-12-06). Icons and touch-feedback layers are omitted.
 * The Open App button is added separately because the website inserts it after the page arrives.
 */
export const OPEN_APP_BUTTON = `
  <ytm-button-renderer data-test="open-app">
    <a class="ytSpecButtonShapeNextHost ytSpecButtonShapeNextOutline" aria-label="Open App"
       href="vnd.youtube://m.youtube.com/watch?v=vvvvvvvvvv1">
      <div class="ytSpecButtonShapeNextButtonTextContent"><span class="ytAttributedStringHost">Open App</span></div>
    </a>
  </ytm-button-renderer>`;

export const topbar = (openApp: string = OPEN_APP_BUTTON) => `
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
export const menuOpenAppItem = `
  <ytm-menu-item data-test="menu-open-app">
    <ytm-button-renderer><a href="vnd.youtube://m.youtube.com/watch?v=vvvvvvvvvv1">Open App</a></ytm-button-renderer>
  </ytm-menu-item>`;
