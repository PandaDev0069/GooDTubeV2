import { buildFilterScript } from '@/features/filtering/script/buildFilterScript';
import { SHORTS_RULES } from '@/features/filtering/shorts/rules';
import { classifyShortsPath } from '@/features/filtering/shorts/shortsUrl';

import {
  channelPage,
  channelShortsGalleryItem,
  channelTabData,
  homePage,
  homePageWithFallbackBar,
  homeShortsShelf,
  ordinaryHomeItem,
  searchPage,
  watchPage,
  youPage,
} from '../../fixtures/shortsMarkup';
import { loadPage, type Page } from '../../support/pageHarness';

const HOME = 'https://m.youtube.com/';
let pages: Page[] = [];

function open(url: string, body: string, options?: Parameters<typeof loadPage>[2]): Page {
  const page = loadPage(url, body, options);
  pages.push(page);
  return page;
}

afterEach(() => {
  for (const page of pages) {
    page.close();
  }
  pages = [];
});

function healthReports(page: Page) {
  return page.messages.filter((m) => m.type === 'health');
}

describe('script text', () => {
  it('is valid JavaScript with the config embedded and no placeholder left', () => {
    const script = buildFilterScript();
    expect(() => new Function(script)).not.toThrow();
    expect(script).not.toContain('__GOODTUBE_CONFIG__');
    expect(script).toContain(SHORTS_RULES.version);
  });
});

describe('selector matching on observed surfaces', () => {
  it('home: hides the Shorts shelf with its header and the Shorts tab, keeps ordinary videos', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('home-shelf'))).toBe(true);
    expect(page.isHidden(page.byTest('pivot-shorts'))).toBe(true);
    expect(page.isHidden(page.byTest('ordinary-vvvvvvvvvv1'))).toBe(false);
    expect(page.isHidden(page.byTest('pivot-home'))).toBe(false);
    expect(page.isHidden(page.byTest('pivot-subs'))).toBe(false);
  });

  it('home: hides the built-in Shorts tab the website shows when its tab data does not load', async () => {
    const page = open(HOME, homePageWithFallbackBar);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('fallback-shorts'))).toBe(true);
    expect(page.isHidden(page.byTest('fallback-home'))).toBe(false);
    expect(page.isHidden(page.byTest('fallback-library'))).toBe(false);
  });

  it('hides a tab that becomes the Shorts tab through a class change', async () => {
    const page = open(HOME, homePageWithFallbackBar);
    page.inject();
    await page.settle();
    const tab = page.byTest('fallback-library').querySelector('.pivot-bar-item-tab') as HTMLElement;
    tab.className = 'pivot-bar-item-tab shorts pivot-bar-fallback-item';
    await page.settle();
    expect(page.isHidden(page.byTest('fallback-library'))).toBe(true);
  });

  it('never hides an ordinary video for "short" in its title', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('ordinary-vvvvvvvvvv2'))).toBe(false);
  });

  it('search: hides the Shorts shelf and single Shorts cards, keeps ordinary cards', async () => {
    const page = open('https://m.youtube.com/results?search_query=cooking', searchPage);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('search-shelf'))).toBe(true);
    expect(page.isHidden(page.byTest('card-sssssssss02'))).toBe(true);
    expect(page.isHidden(page.byTest('card-sssssssss01'))).toBe(false);
    // `feature=shorts` on a watch link is an ordinary watch page (observed: no redirect).
    expect(page.isHidden(page.byTest('card-sssssssss03'))).toBe(false);
    // The section holds ordinary videos too, so it is not hidden whole.
    expect(page.isHidden(page.byTest('search-section'))).toBe(false);
  });

  it('watch page: hides the reel shelf, keeps recommendations', async () => {
    const page = open('https://m.youtube.com/watch?v=wwwwwwwww01', watchPage);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('reel-shelf'))).toBe(true);
    expect(page.isHidden(page.byTest('card-wwwwwwwww01'))).toBe(false);
    expect(page.isHidden(page.byTest('card-wwwwwwwww02'))).toBe(false);
  });

  it('signed-in You page: hides Shorts history cards whole (with their menu), keeps the row', async () => {
    const page = open('https://m.youtube.com/feed/you', youPage);
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('you-card-yyyyyyyyy02'))).toBe(true);
    expect(page.isHidden(page.byTest('you-card-yyyyyyyyy01'))).toBe(false);
    expect(page.isHidden(page.byTest('you-card-yyyyyyyyy03'))).toBe(false);
    expect(page.isHidden(page.byTest('you-history-row'))).toBe(false);
    expect(page.isHidden(page.byTest('you-history-section'))).toBe(false);
  });

  it.each([
    ['English', ['Home', 'Videos', 'Shorts', 'Live']],
    ['Japanese', ['ホーム', '動画', 'ショート', 'ライブ']],
  ])('channel (%s): hides the tab whose page data URL is the Shorts tab', async (_lang, titles) => {
    const page = open('https://m.youtube.com/@x', channelPage(titles));
    (page.document.querySelector('ytm-browse') as unknown as { data: unknown }).data =
      channelTabData(titles, ['featured', 'videos', 'shorts', 'streams']);
    page.inject();
    await page.settle();
    const tabs = [...page.document.querySelectorAll('yt-tab-shape')];
    expect(tabs.map((t) => page.isHidden(t))).toEqual([false, false, true, false]);
    expect(page.isHidden(page.byTest('channel-video'))).toBe(false);
  });

  it('channel: uses page data, not text, when a language has an unknown title', async () => {
    const titles = ['Accueil', 'Vidéos', 'Courtes', 'En direct'];
    const page = open('https://m.youtube.com/@x', channelPage(titles));
    (page.document.querySelector('ytm-browse') as unknown as { data: unknown }).data =
      channelTabData(titles, ['featured', 'videos', 'shorts', 'streams']);
    page.inject();
    await page.settle();
    const tabs = [...page.document.querySelectorAll('yt-tab-shape')];
    expect(tabs.map((t) => page.isHidden(t))).toEqual([false, false, true, false]);
  });

  it('channel: falls back to known titles when page data is missing', async () => {
    const page = open('https://m.youtube.com/@x', channelPage(['ホーム', 'ショート']));
    page.inject();
    await page.settle();
    const tabs = [...page.document.querySelectorAll('yt-tab-shape')];
    expect(tabs.map((t) => page.isHidden(t))).toEqual([false, true]);
  });
});

describe('dynamic content', () => {
  it('hides Shorts inserted later (infinite scroll) and reports counts', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    const grid = page.document.querySelector('ytm-rich-grid-renderer');
    grid?.insertAdjacentHTML(
      'beforeend',
      `${homeShortsShelf()}${ordinaryHomeItem('vvvvvvvvvv3')}`.replace(
        'data-test="home-shelf"',
        'data-test="late-shelf"',
      ),
    );
    await page.settle();
    expect(page.isHidden(page.byTest('late-shelf'))).toBe(true);
    expect(page.isHidden(page.byTest('ordinary-vvvvvvvvvv3'))).toBe(false);
  });

  it('hides a card whose link is changed to a Shorts route', async () => {
    const page = open('https://m.youtube.com/results?search_query=x', searchPage);
    page.inject();
    await page.settle();
    const card = page.byTest('card-sssssssss01');
    card.querySelector('a')?.setAttribute('href', '/shorts/sssssssss01');
    await page.settle();
    expect(page.isHidden(card)).toBe(true);
  });

  it('shows a recycled container again when its Shorts content is replaced by an ordinary video', async () => {
    const page = open('https://m.youtube.com/results?search_query=x', searchPage);
    page.inject();
    await page.settle();
    const card = page.byTest('card-sssssssss02');
    expect(page.isHidden(card)).toBe(true);
    card.querySelector('a')?.setAttribute('href', '/watch?v=sssssssss02');
    await page.settle();
    expect(page.isHidden(card)).toBe(false);
  });

  it('hides a channel Shorts gallery item added during scrolling', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    page.document.body.insertAdjacentHTML('beforeend', channelShortsGalleryItem('ggggggggg01'));
    await page.settle();
    expect(page.isHidden(page.byTest('gallery-ggggggggg01'))).toBe(true);
  });

  it('processes only added subtrees: work grows with inserted nodes, not page size', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    const before = healthReports(page).at(-1);
    page.document.body.insertAdjacentHTML('beforeend', ordinaryHomeItem('vvvvvvvvvv9'));
    await page.settle();
    await new Promise((r) => setTimeout(r, 1100)); // throttled health report
    const after = healthReports(page).at(-1);
    expect(after).toBeDefined();
    expect(Number(after?.nodes) - Number(before?.nodes ?? 0)).toBeLessThanOrEqual(3);
  });
});

describe('initialization and cleanup', () => {
  it('is idempotent: a second injection of the same version keeps one style and one instance', async () => {
    const page = open(HOME, homePage);
    page.inject();
    page.inject();
    await page.settle();
    expect(page.document.querySelectorAll('#goodtube-shorts-style')).toHaveLength(1);
    const clicks = () => healthReports(page).at(-1)?.clicks;
    const link = page.document.querySelector('a[href^="/shorts/"]') as HTMLElement;
    link.click();
    page.inject(); // forces a fresh report
    expect(clicks()).toBe(1); // one click listener, not two
  });

  it('dispose removes the style, listeners, history hooks and global', async () => {
    const page = open(HOME, homePage);
    const originalPush = page.window.history.pushState;
    page.inject();
    await page.settle();
    const api = page.window.__goodtubeShortsFilter as { dispose: () => void };
    api.dispose();
    expect(page.document.getElementById('goodtube-shorts-style')).toBeNull();
    expect(page.window.history.pushState).toBe(originalPush);
    expect(page.window.__goodtubeShortsFilter).toBeUndefined();
    const link = page.document.querySelector('a[href^="/shorts/"]') as HTMLAnchorElement;
    const event = new page.window.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('reports health with version and counts but no URLs or titles', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    const report = healthReports(page).at(-1);
    expect(report).toMatchObject({ source: 'goodtube-filter', v: 1, ok: true });
    expect(report?.version).toBe(SHORTS_RULES.version);
    const text = JSON.stringify(page.messages);
    expect(text).not.toMatch(/watch|shorts\/|Video|Short a|youtube\.com/);
  });
});

describe('exclusion from non-YouTube documents', () => {
  it.each([
    'https://accounts.google.com/ServiceLogin',
    'https://accounts.youtube.com/accounts/SetSID',
    'https://evil.example/shorts/aaaaaaaaaa1',
    'https://m.youtube.com.evil.example/',
    'http://m.youtube.com/',
  ])('does nothing on %s', (url) => {
    const page = open(url, homePage);
    const originalPush = page.window.history.pushState;
    page.inject();
    expect(page.document.getElementById('goodtube-shorts-style')).toBeNull();
    expect(page.window.__goodtubeShortsFilter).toBeUndefined();
    expect(page.window.history.pushState).toBe(originalPush);
    expect(page.messages).toHaveLength(0);
    expect(page.document.querySelector('[data-goodtube-shorts]')).toBeNull();
  });

  it('does nothing in a sub-frame', () => {
    const page = open(HOME, '<iframe></iframe>');
    const frame = page.document.querySelector('iframe') as HTMLIFrameElement;
    const frameWindow = frame.contentWindow as unknown as {
      eval: (s: string) => unknown;
      document: Document;
    };
    frameWindow.eval(buildFilterScript());
    expect(frameWindow.document.getElementById('goodtube-shorts-style')).toBeNull();
  });
});

describe('route guard', () => {
  it('hides the page, pauses media and reports when the page enters a Shorts route', async () => {
    const page = open(HOME, `${homePage}<video data-test="player"></video>`);
    page.inject();
    await page.settle();
    page.window.history.pushState({}, '', '/shorts/aaaaaaaaaa1');
    const root = page.document.documentElement;
    expect(root.getAttribute('data-goodtube-blocked')).toBe('player');
    expect(root.style.getPropertyValue('visibility')).toBe('hidden');
    expect(page.byTest('player').getAttribute('data-test-paused')).toBe('true');
    expect(page.messages.filter((m) => m.type === 'route')).toEqual([
      expect.objectContaining({ kind: 'player' }),
    ]);
  });

  it('keeps media paused while blocked and releases the page when the route is left', async () => {
    const page = open(HOME, `${homePage}<video data-test="player"></video>`);
    page.inject();
    page.window.history.replaceState({}, '', '/@x/shorts');
    const video = page.byTest('player');
    video.removeAttribute('data-test-paused');
    video.dispatchEvent(new page.window.Event('play'));
    expect(video.getAttribute('data-test-paused')).toBe('true');
    page.window.history.pushState({}, '', '/watch?v=vvvvvvvvvv1');
    const root = page.document.documentElement;
    expect(root.hasAttribute('data-goodtube-blocked')).toBe(false);
    expect(root.style.getPropertyValue('visibility')).toBe('');
    video.removeAttribute('data-test-paused');
    video.dispatchEvent(new page.window.Event('play'));
    expect(video.hasAttribute('data-test-paused')).toBe(false);
  });

  it('blocks a page that was loaded directly at a Shorts route', () => {
    const page = open('https://m.youtube.com/shorts/aaaaaaaaaa1', '<video></video>');
    page.inject();
    expect(page.document.documentElement.getAttribute('data-goodtube-blocked')).toBe('player');
  });

  it('detects back/forward (popstate) into a Shorts route', () => {
    const page = open(HOME, homePage);
    page.inject();
    page.window.history.replaceState({}, '', '/shorts/aaaaaaaaaa1');
    page.document.documentElement.removeAttribute('data-goodtube-blocked');
    page.window.dispatchEvent(new page.window.PopStateEvent('popstate'));
    expect(page.document.documentElement.getAttribute('data-goodtube-blocked')).toBe('player');
  });

  it.each([
    '/shorts/aaaaaaaaaa1',
    '/shorts',
    '/SHORTS/aaaaaaaaaa1',
    '/%73horts/aaaaaaaaaa1',
    '/shorts/aaaaaaaaaa1/?si=x',
    '/@handle/shorts',
    '/channel/UCaaaaaaaaaaaaaaaaaaaaaa/shorts',
    '/c/name/shorts',
    '/user/name/shorts',
    '/watch?v=shorts',
    '/results?search_query=shorts',
    '/feed/shorts',
    '/@shorts',
    '/@handle/videos',
    '/channel/shorts',
    '/hashtag/shorts',
    '/playlist?list=shorts',
  ])('page and app classify %s the same way', (path) => {
    const page = open(HOME, '');
    page.inject();
    page.window.history.replaceState({}, '', path);
    const blocked = page.document.documentElement.getAttribute('data-goodtube-blocked');
    const app = classifyShortsPath(path);
    expect(blocked).toBe(app.isShorts ? app.kind : null);
  });
});

describe('click guard', () => {
  it('cancels a tap on a Shorts link before the website handles it', async () => {
    const page = open(HOME, homePage);
    page.inject();
    await page.settle();
    const websiteHandler = jest.fn();
    page.document.addEventListener('click', websiteHandler);
    const link = page.document.querySelector('a[href^="/shorts/"]') as HTMLAnchorElement;
    const event = new page.window.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(websiteHandler).not.toHaveBeenCalled();
    expect(page.messages.some((m) => m.type === 'blocked-click')).toBe(true);
  });

  it('cancels a tap on the Shorts navigation tab', async () => {
    const page = open(HOME, homePage);
    page.inject();
    const marker = page.document.querySelector('.pivot-shorts') as HTMLElement;
    const event = new page.window.MouseEvent('click', { bubbles: true, cancelable: true });
    marker.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('cancels a tap on the fallback Shorts navigation tab', async () => {
    const page = open(HOME, homePageWithFallbackBar);
    page.inject();
    const marker = page.document.querySelector('.pivot-bar-item-tab.shorts') as HTMLElement;
    const event = new page.window.MouseEvent('click', { bubbles: true, cancelable: true });
    marker.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('lets taps on ordinary videos through', async () => {
    const page = open(HOME, homePage);
    page.inject();
    const link = page.document.querySelector('a[href^="/watch"]') as HTMLAnchorElement;
    const event = new page.window.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('injection at Android page start (before the root element exists)', () => {
  it('installs fully once the parser creates the document', async () => {
    const page = open(HOME, '');
    const doc = page.document;
    doc.removeChild(doc.documentElement);
    page.inject();
    expect(page.window.__goodtubeShortsFilter).toBeDefined();
    const html = doc.createElement('html');
    html.innerHTML = `<head></head><body>${homePage}<video data-test="player"></video></body>`;
    doc.appendChild(html);
    await page.settle();
    expect(doc.getElementById('goodtube-shorts-style')).not.toBeNull();
    expect(page.isHidden(page.byTest('home-shelf'))).toBe(true);
    expect(page.isHidden(page.byTest('pivot-shorts'))).toBe(true);
    // Route and click guards are active too.
    page.window.history.pushState({}, '', '/shorts/aaaaaaaaaa1');
    expect(doc.documentElement.getAttribute('data-goodtube-blocked')).toBe('player');
    expect(healthReports(page).every((m) => m.ok === true)).toBe(true);
  });

  it('blocks a Shorts document whose root element appears after injection', async () => {
    const page = open('https://m.youtube.com/shorts/aaaaaaaaaa1', '');
    const doc = page.document;
    doc.removeChild(doc.documentElement);
    page.inject();
    const html = doc.createElement('html');
    html.innerHTML = '<head></head><body><video data-test="player"></video></body>';
    doc.appendChild(html);
    await page.settle();
    expect(doc.documentElement.getAttribute('data-goodtube-blocked')).toBe('player');
    expect(page.byTest('player').getAttribute('data-test-paused')).toBe('true');
  });
});

describe('failure behavior', () => {
  it('a failed installation leaves no instance behind, so the next injection installs', async () => {
    const page = open(HOME, homePage);
    const Working = page.window.MutationObserver;
    page.window.MutationObserver = function Broken() {
      throw new Error('unavailable');
    } as unknown as typeof MutationObserver;
    page.inject();
    expect(page.window.__goodtubeShortsFilter).toBeUndefined();
    expect(page.document.getElementById('goodtube-shorts-style')).toBeNull();
    page.window.MutationObserver = Working;
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('home-shelf'))).toBe(true);
    expect(healthReports(page).at(-1)).toMatchObject({ ok: true });
  });

  it('reports ok:false when it cannot install', () => {
    const page = open(HOME, homePage);
    page.window.MutationObserver = function Broken() {
      throw new Error('unavailable');
    } as unknown as typeof MutationObserver;
    page.inject();
    expect(healthReports(page).at(-1)).toMatchObject({ ok: false, version: SHORTS_RULES.version });
  });

  it('still hides Shorts when the bridge to the app is missing', async () => {
    const page = open(HOME, homePage, { bridge: false });
    page.inject();
    await page.settle();
    expect(page.isHidden(page.byTest('home-shelf'))).toBe(true);
  });

  it('a newer rule version replaces the running instance', async () => {
    const page = open(HOME, homePage);
    page.inject();
    const first = page.window.__goodtubeShortsFilter as { version: string };
    page.window.eval(buildFilterScript({ ...SHORTS_RULES, version: '2099.01.01-1' }));
    const second = page.window.__goodtubeShortsFilter as { version: string };
    expect(first.version).toBe(SHORTS_RULES.version);
    expect(second.version).toBe('2099.01.01-1');
    expect(page.document.querySelectorAll('#goodtube-shorts-style')).toHaveLength(1);
  });
});
