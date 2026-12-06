import {
  OPEN_APP_BUTTON_SELECTOR,
  WATCH_ATTRIBUTE,
} from '@/features/filtering/cosmetic/openAppButton';
import { filterScriptFor } from '@/features/filtering/integration/useShortsGuard';
import { buildFilterScript, pageScriptConfig } from '@/features/filtering/script/buildFilterScript';
import { buildStylesheet, SHORTS_RULES } from '@/features/filtering/shorts/rules';

import { menuOpenAppItem, OPEN_APP_BUTTON, topbar } from '../../fixtures/topbarMarkup';
import { loadPage, type Page } from '../../support/pageHarness';

const WATCH = 'https://m.youtube.com/watch?v=vvvvvvvvvv1';
let pages: Page[] = [];

function open(url: string, body: string, ios = true): Page {
  const page = loadPage(url, body, { hideOpenAppButton: ios });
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

describe('Open App button on iOS watch pages (ADR-052)', () => {
  it('hides only the Open App button; the logo, Search and More options stay', async () => {
    const page = open(WATCH, topbar());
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
    page.byTest('topbar-content').insertAdjacentHTML('afterbegin', OPEN_APP_BUTTON);
    expect(displayed(page, 'open-app')).toBe(false);
  });

  it('keeps the button hidden while moving between videos', async () => {
    const page = open(WATCH, topbar());
    page.inject();
    await page.settle();
    page.window.history.pushState({}, '', '/watch?v=vvvvvvvvvv2');
    // The website re-renders the top bar for the next video.
    page.byTest('open-app').remove();
    page.byTest('topbar-content').insertAdjacentHTML('afterbegin', OPEN_APP_BUTTON);
    expect(marked(page)).toBe(true);
    expect(displayed(page, 'open-app')).toBe(false);
    page.window.history.replaceState({}, '', '/watch?v=vvvvvvvvvv3');
    expect(displayed(page, 'open-app')).toBe(false);
  });

  it('applies only on watch pages: other routes and back/forward release it', async () => {
    const page = open(WATCH, topbar());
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

  it('is not applied on home, results or Shorts routes', async () => {
    for (const url of [
      'https://m.youtube.com/',
      'https://m.youtube.com/results?search_query=x',
      'https://m.youtube.com/shorts/aaaaaaaaaa1',
      'https://m.youtube.com/watchlater',
    ]) {
      const page = open(url, topbar());
      page.inject();
      await page.settle();
      expect(marked(page)).toBe(false);
    }
  });

  it('leaves app links outside the top bar alone', async () => {
    const page = open(WATCH, `${topbar()}${menuOpenAppItem}`);
    page.inject();
    await page.settle();
    expect(displayed(page, 'menu-open-app')).toBe(true);
    const menuLink = page.byTest('menu-open-app').querySelector('ytm-button-renderer');
    expect(menuLink?.matches(OPEN_APP_BUTTON_SELECTOR)).toBe(false);
  });

  it('dispose removes the watch marker with the stylesheet', async () => {
    const page = open(WATCH, topbar());
    page.inject();
    await page.settle();
    (page.window.__goodtubeShortsFilter as { dispose: () => void }).dispose();
    expect(marked(page)).toBe(false);
    expect(displayed(page, 'open-app')).toBe(true);
  });
});

describe('Android is unchanged', () => {
  it('the Android script is exactly the script without the rule', () => {
    expect(filterScriptFor('android')).toBe(buildFilterScript());
    expect(filterScriptFor('android')).not.toContain(WATCH_ATTRIBUTE);
    expect(pageScriptConfig().stylesheet).toBe(buildStylesheet(SHORTS_RULES));
    expect(pageScriptConfig().watch).toBeNull();
  });

  it('the iOS script carries the rule', () => {
    expect(filterScriptFor('ios')).toContain(WATCH_ATTRIBUTE);
    expect(() => new Function(filterScriptFor('ios'))).not.toThrow();
  });

  it('without the rule a watch page keeps its button and is never marked', async () => {
    const page = open(WATCH, topbar(), false);
    page.inject();
    await page.settle();
    expect(marked(page)).toBe(false);
    expect(displayed(page, 'open-app')).toBe(true);
  });
});
