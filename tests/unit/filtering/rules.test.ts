import { JSDOM } from 'jsdom';

import { buildStylesheet, cssHideSelectors, SHORTS_RULES } from '@/features/filtering/shorts/rules';

import {
  homePage,
  homePageWithFallbackBar,
  searchPage,
  watchPage,
  youPage,
} from '../../fixtures/shortsMarkup';

describe('Shorts rule set', () => {
  it('has a version', () => {
    expect(SHORTS_RULES.version).toMatch(/^\d{4}\.\d{2}\.\d{2}-\d+$/);
  });

  it('uses no text-only or generated-class selectors for items and containers', () => {
    for (const selector of [...SHORTS_RULES.itemSelectors, ...SHORTS_RULES.containerSelectors]) {
      expect(selector).toMatch(/^[a-z]+(-[a-z]+)+$/); // custom element names only
    }
  });

  it('every stylesheet selector is valid', () => {
    const { document } = new JSDOM('<!DOCTYPE html><body></body>').window;
    for (const selector of cssHideSelectors(SHORTS_RULES)) {
      expect(() => document.querySelectorAll(selector)).not.toThrow();
    }
  });

  it.each([
    ['home', homePage, ['home-shelf', 'pivot-shorts']],
    [
      'home with the fallback navigation bar',
      homePageWithFallbackBar,
      ['home-shelf', 'fallback-shorts'],
    ],
    ['search', searchPage, ['search-shelf', 'card-sssssssss02', 'pivot-shorts']],
    ['watch', watchPage, ['reel-shelf']],
    ['signed-in You', youPage, ['you-card-yyyyyyyyy02']],
  ])(
    'stylesheet selectors match the observed %s Shorts containers and nothing else',
    (_n, html, ids) => {
      const { document } = new JSDOM(`<!DOCTYPE html><body>${html}</body>`).window;
      const matched = new Set<string>();
      for (const selector of cssHideSelectors(SHORTS_RULES)) {
        for (const el of document.querySelectorAll(selector)) {
          const container = el.closest('[data-test]');
          if (container !== null) {
            matched.add(container.getAttribute('data-test') ?? '');
          }
        }
      }
      // Lockups inside a hidden container resolve to that container's data-test id.
      expect([...matched].sort()).toEqual([...ids].sort());
    },
  );

  it('hides the page body on a blocked route', () => {
    expect(buildStylesheet(SHORTS_RULES)).toContain('html[data-goodtube-blocked] body');
  });
});
