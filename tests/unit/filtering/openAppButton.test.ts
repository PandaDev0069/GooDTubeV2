import {
  OPEN_APP_BUTTON_SELECTORS,
  WATCH_ATTRIBUTE,
} from '@/features/filtering/cosmetic/openAppButton';
import { buildFilterScript, pageScriptConfig } from '@/features/filtering/script/buildFilterScript';
import { buildStylesheet, SHORTS_RULES } from '@/features/filtering/shorts/rules';

import {
  type AppLinkPlatform,
  menuOpenAppItem,
  openAppButton,
  otherAppButtons,
  topbar,
  topbarWebButton,
} from '../../fixtures/topbarMarkup';
import { loadPage, type Page } from '../../support/pageHarness';

const WATCH = 'https://m.youtube.com/watch?v=vvvvvvvvvv1';
let pages: Page[] = [];

function open(url: string, body: string): Page {
  const page = loadPage(url, body);
  pages.push(page);
  return page;
}

afterEach(() => {
  for (const page of pages) {
    page.close();
  }
  pages = [];
});

function displayed(page: Page, id: string): boolean {
  return page.window.getComputedStyle(page.byTest(id)).display !== 'none';
}

function marked(page: Page): boolean {
  return page.document.documentElement.hasAttribute(WATCH_ATTRIBUTE);
}

describe('stylesheet', () => {
  it('keeps the Shorts rules and adds the Open App rule after them', () => {
    const { stylesheet } = pageScriptConfig();
    expect(stylesheet.startsWith(buildStylesheet(SHORTS_RULES))).toBe(true);
    expect(stylesheet).toContain(WATCH_ATTRIBUTE);
    expect(() => new Function(buildFilterScript())).not.toThrow();
  });
});

describe.each<AppLinkPlatform>(['ios', 'android'])(
  'Open App button on watch pages, %s link (ADR-052)',
  (platform) => {
    const button = openAppButton(platform);

    it('hides only the Open App button; the logo, Search and More options stay', async () => {
      const page = open(WATCH, topbar(button));
      page.inject();
      await page.settle();
      expect(marked(page)).toBe(true);
      expect(displayed(page, 'open-app')).toBe(false);
      expect(displayed(page, 'logo')).toBe(true);
      expect(displayed(page, 'search')).toBe(true);
      expect(displayed(page, 'more')).toBe(true);
      expect(displayed(page, 'topbar-content')).toBe(true);
    });

    it('hides the button when the website inserts it after the page arrives', async () => {
      const page = open(WATCH, topbar(''));
      page.inject();
      await page.settle();
      page.byTest('topbar-content').insertAdjacentHTML('afterbegin', button);
      expect(displayed(page, 'open-app')).toBe(false);
    });

    it('keeps the button hidden while moving between videos', async () => {
      const page = open(WATCH, topbar(button));
      page.inject();
      await page.settle();
      page.window.history.pushState({}, '', '/watch?v=vvvvvvvvvv2');
      // The website re-renders the top bar for the next video.
      page.byTest('open-app').remove();
      page.byTest('topbar-content').insertAdjacentHTML('afterbegin', button);
      expect(marked(page)).toBe(true);
      expect(displayed(page, 'open-app')).toBe(false);
      page.window.history.replaceState({}, '', '/watch?v=vvvvvvvvvv3');
      expect(displayed(page, 'open-app')).toBe(false);
    });

    it('applies only on watch pages: other routes and back/forward release it', async () => {
      const page = open(WATCH, topbar(button));
      page.inject();
      await page.settle();
      page.window.history.pushState({}, '', '/');
      expect(marked(page)).toBe(false);
      expect(displayed(page, 'open-app')).toBe(true);
      page.window.history.replaceState({}, '', '/watch?v=vvvvvvvvvv1');
      page.document.documentElement.removeAttribute(WATCH_ATTRIBUTE);
      page.window.dispatchEvent(new page.window.PopStateEvent('popstate'));
      expect(displayed(page, 'open-app')).toBe(false);
    });

    it('leaves app links outside the top bar and website buttons in it alone', async () => {
      const page = open(
        WATCH,
        `${topbar(`${button}${topbarWebButton}`)}${menuOpenAppItem(platform)}`,
      );
      page.inject();
      await page.settle();
      expect(displayed(page, 'open-app')).toBe(false);
      expect(displayed(page, 'web-button')).toBe(true);
      expect(displayed(page, 'menu-open-app')).toBe(true);
      const menuButton = page.byTest('menu-open-app').querySelector('ytm-button-renderer');
      expect(OPEN_APP_BUTTON_SELECTORS.some((s) => menuButton?.matches(s))).toBe(false);
    });

    it('keeps a button for another app visible in the same top bar', async () => {
      const page = open(WATCH, topbar(`${button}${otherAppButtons}`));
      page.inject();
      await page.settle();
      expect(displayed(page, 'open-app')).toBe(false);
      expect(displayed(page, 'other-app')).toBe(true);
      expect(displayed(page, 'other-app-scheme')).toBe(true);
    });

    it('dispose removes the watch marker with the stylesheet', async () => {
      const page = open(WATCH, topbar(button));
      page.inject();
      await page.settle();
      (page.window.__goodtubeShortsFilter as { dispose: () => void }).dispose();
      expect(marked(page)).toBe(false);
      expect(displayed(page, 'open-app')).toBe(true);
    });
  },
);

describe('routes that are not watch pages', () => {
  it('are never marked: home, results, Shorts, Watch later', async () => {
    for (const url of [
      'https://m.youtube.com/',
      'https://m.youtube.com/results?search_query=x',
      'https://m.youtube.com/shorts/aaaaaaaaaa1',
      'https://m.youtube.com/watchlater',
    ]) {
      const page = open(url, topbar(openAppButton('android')));
      page.inject();
      await page.settle();
      expect(marked(page)).toBe(false);
      expect(displayed(page, 'open-app')).toBe(true);
    }
  });
});
