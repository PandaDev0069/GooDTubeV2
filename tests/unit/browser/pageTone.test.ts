import {
  pageTone,
  WEBSITE_DARK_BACKGROUND,
  WEBSITE_LIGHT_BACKGROUND,
  websiteBackground,
} from '@/features/browser/navigation/pageTone';

describe('pageTone (M7.2)', () => {
  it.each([
    'https://m.youtube.com/watch?v=abcdefghijk',
    'https://m.youtube.com/watch?v=abcdefghijk&t=30s',
    'https://www.youtube.com/watch?v=abcdefghijk',
    'https://m.youtube.com/WATCH?v=abcdefghijk',
    'https://m.youtube.com/watch/',
  ])('treats the watch page %s as dark', (url) => {
    expect(pageTone(url)).toBe('dark');
  });

  it.each([
    'https://m.youtube.com/',
    'https://m.youtube.com/results?search_query=watch',
    'https://m.youtube.com/@channel/videos',
    'https://m.youtube.com/feed/subscriptions',
    'https://m.youtube.com/watchlater',
    'https://m.youtube.com/playlist?list=WL&watch=1',
    // Not a YouTube content page: sign-in, other hosts, other schemes, malformed input.
    'https://accounts.google.com/watch',
    'https://evil.example/watch?v=abcdefghijk',
    'http://m.youtube.com/watch?v=abcdefghijk',
    'about:blank',
    '',
  ])('follows the system theme for %p', (url) => {
    expect(pageTone(url)).toBe('system');
  });
});

describe('websiteBackground', () => {
  it('matches the website: dark for its watch page and dark theme, white otherwise', () => {
    expect(websiteBackground('dark', 'light')).toBe(WEBSITE_DARK_BACKGROUND);
    expect(websiteBackground('dark', 'dark')).toBe(WEBSITE_DARK_BACKGROUND);
    expect(websiteBackground('system', 'dark')).toBe(WEBSITE_DARK_BACKGROUND);
    expect(websiteBackground('system', 'light')).toBe(WEBSITE_LIGHT_BACKGROUND);
  });
});
