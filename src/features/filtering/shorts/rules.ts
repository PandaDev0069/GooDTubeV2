/**
 * Versioned Shorts rule set (selector registry) for the mobile website, from the observations in
 * docs/research/m2-shorts-investigation.md. When the website changes, update the selectors here,
 * add a fixture test for the new markup and bump `version`; no other module needs to change.
 *
 * Principles:
 * - Structure and validated links only: a card is a Short when it is a Shorts lockup element or
 *   links to a Shorts route. Duration, aspect ratio and titles are never used.
 * - Localized text is used only as a fallback beside a structural signal (channel tab titles).
 * - Containers are hidden whole (shelf with its header, card with its metadata), never page
 *   ancestors above them.
 */
export interface ShortsRuleSet {
  readonly version: string;
  /** Elements that are Shorts by their type, independent of links. */
  readonly itemSelectors: readonly string[];
  /** Candidate links; each is confirmed by classifying its path before it counts. */
  readonly linkSelector: string;
  /**
   * Containers to hide around a Shorts item, most specific last. The outermost match within the
   * list order wins, so a Home shelf hides with its header and a search card hides whole.
   */
  readonly containerSelectors: readonly string[];
  /**
   * Bottom navigation: elements that mark the Shorts tab (any one is enough) and the item to hide
   * around them.
   */
  readonly navigationTab: {
    readonly markerSelectors: readonly string[];
    readonly itemSelector: string;
  };
  /** Channel tabs: the tab element, its title attribute and the page data holding tab URLs. */
  readonly channelTabs: {
    readonly tabTagName: string;
    readonly titleAttribute: string;
    readonly dataHostSelector: string;
    /** Used only when the page data is unavailable (for example during a route change). */
    readonly fallbackTitles: readonly string[];
  };
  /** Elements present only in the Shorts player; used as a health signal for blocked routes. */
  readonly playerSelectors: readonly string[];
}

export const SHORTS_RULES: ShortsRuleSet = {
  version: '2026.12.03-1',
  itemSelectors: ['ytm-shorts-lockup-view-model', 'ytm-reel-shelf-renderer'],
  linkSelector: 'a[href*="/shorts"]',
  containerSelectors: [
    // Home feed shelf (with header), watch-page reel shelf, search shelf.
    'ytm-rich-section-renderer',
    'ytm-reel-shelf-renderer',
    'grid-shelf-view-model',
    // Single cards: channel Shorts gallery item, search result card, channel list card,
    // signed-in You page history row card (its menu button sits outside the links).
    'ytm-rich-item-renderer',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
    'ytm-video-card-renderer',
    'ytm-shorts-lockup-view-model',
  ],
  navigationTab: {
    markerSelectors: [
      // Tab built from the website's tab data.
      '.pivot-bar-item-tab.pivot-shorts',
      // Built-in tab the website shows when its tab data does not load (seen after a network
      // drop); it opens the Shorts player like the other one.
      '.pivot-bar-item-tab.shorts',
    ],
    itemSelector: 'ytm-pivot-bar-item-renderer',
  },
  channelTabs: {
    tabTagName: 'yt-tab-shape',
    titleAttribute: 'tab-title',
    dataHostSelector: 'ytm-browse',
    fallbackTitles: ['Shorts', 'ショート'],
  },
  playerSelectors: ['shorts-page', 'shorts-video', 'ytm-reel-player-overlay-renderer'],
};

/**
 * Selectors for the document-start stylesheet. `:has()` lets the engine hide Shorts containers
 * as soon as they are parsed, before any script runs (Android WebView 145 and iOS 26 support it;
 * the script reports support in its health message). The script's own marking is the fallback.
 */
export function cssHideSelectors(rules: ShortsRuleSet): string[] {
  const shortsInside = [...rules.itemSelectors, 'a[href^="/shorts"]'].join(', ');
  const containers = rules.containerSelectors.filter((s) => !rules.itemSelectors.includes(s));
  return [
    ...rules.itemSelectors,
    ...containers.map((container) => `${container}:has(${shortsInside})`),
    ...rules.navigationTab.markerSelectors.map(
      (marker) => `${rules.navigationTab.itemSelector}:has(${marker})`,
    ),
    ...rules.channelTabs.fallbackTitles.map(
      (title) => `${rules.channelTabs.tabTagName}[${rules.channelTabs.titleAttribute}="${title}"]`,
    ),
  ];
}

/** Attribute the script sets on hidden containers, and on `<html>` while on a Shorts route. */
export const HIDDEN_ATTRIBUTE = 'data-goodtube-shorts';
export const BLOCKED_ATTRIBUTE = 'data-goodtube-blocked';

export function buildStylesheet(rules: ShortsRuleSet): string {
  const hide = [...cssHideSelectors(rules), `[${HIDDEN_ATTRIBUTE}]`].join(',\n');
  return [
    `${hide} { display: none !important; }`,
    // On a Shorts route the page is hidden until the app has navigated away.
    `html[${BLOCKED_ATTRIBUTE}] body { visibility: hidden !important; }`,
  ].join('\n');
}
