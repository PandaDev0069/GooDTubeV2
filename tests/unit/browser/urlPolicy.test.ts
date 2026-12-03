import {
  AUTH_HOSTS,
  decideNavigation,
  HOME_URL,
  isUnauthorizedPage,
  pageArea,
  parseHttpsUrl,
  YOUTUBE_HOSTS,
} from '@/features/browser/navigation/urlPolicy';

describe('parseHttpsUrl', () => {
  it.each([
    ['https://m.youtube.com/', 'm.youtube.com', '/'],
    ['https://m.youtube.com', 'm.youtube.com', '/'],
    ['https://www.youtube.com/watch?v=abc&t=10', 'www.youtube.com', '/watch?v=abc&t=10'],
    ['https://m.youtube.com?x=1', 'm.youtube.com', '?x=1'],
    ['https://m.youtube.com#top', 'm.youtube.com', '#top'],
    ['https://xn--n8j.example/', 'xn--n8j.example', '/'],
  ])('accepts %s', (raw, host, path) => {
    expect(parseHttpsUrl(raw)).toEqual({ ok: true, host, path });
  });

  it.each([
    ['', 'malformed'],
    ['http://m.youtube.com/', 'not-https'],
    ['javascript:alert(1)', 'not-https'],
    ['HTTPS://M.YOUTUBE.COM/', 'not-https'],
    ['https://user:pass@m.youtube.com/', 'credentials'],
    ['https://m.youtube.com@evil.example/', 'credentials'],
    ['https://m.youtube.com:8443/', 'port'],
    ['https://m.youtube.com:443/', 'port'],
    ['https://M.YouTube.com/', 'malformed'],
    ['https://m.youtube.com./', 'malformed'],
    ['https://-m.youtube.com/', 'malformed'],
    ['https://m%2eyoutube.com/', 'malformed'],
    ['https://127.0.0.1/', 'malformed'],
    ['https://[::1]/', 'malformed'],
    ['https:///m.youtube.com/', 'malformed'],
    ['https://m.youtube.com\\@evil.example/', 'malformed'],
    [' https://m.youtube.com/', 'malformed'],
    ['https://m.youtube.com/\n', 'malformed'],
    ['https://m.you\ttube.com/', 'malformed'],
    [`https://m.youtube.com/${'a'.repeat(9000)}`, 'malformed'],
  ])('rejects %j as %s', (raw, reason) => {
    expect(parseHttpsUrl(raw)).toEqual({ ok: false, reason });
  });

  // Oracle: whenever the strict parser accepts a URL, a WHATWG parser must agree on the host.
  // React Native's own URL class does not meet this (see urlPolicy.ts).
  it.each([
    'https://m.youtube.com/',
    'https://evil.example#@m.youtube.com',
    'https://evil.example?@m.youtube.com/',
    'https://evil.example/@m.youtube.com',
    'https://m.youtube.com.evil.example/',
    'https://youtube.com.evil.example/path',
    'https://evil.example/?next=https://m.youtube.com/',
    'https://www.youtube.com/watch?v=x#t=1',
  ])('agrees with WHATWG URL on the host of %s', (raw) => {
    const parsed = parseHttpsUrl(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.host).toBe(new URL(raw).hostname);
    }
  });
});

describe('decideNavigation (top frame)', () => {
  it('allows the home URL', () => {
    expect(decideNavigation(HOME_URL, true)).toEqual({ action: 'allow', area: 'youtube' });
  });

  it.each(YOUTUBE_HOSTS)('allows exact host %s as content', (host) => {
    expect(decideNavigation(`https://${host}/results?search_query=x`, true)).toEqual({
      action: 'allow',
      area: 'youtube',
    });
  });

  it.each(AUTH_HOSTS)('allows sign-in host %s as auth', (host) => {
    expect(decideNavigation(`https://${host}/ServiceLogin?service=youtube`, true)).toEqual({
      action: 'allow',
      area: 'auth',
    });
  });

  it.each([
    ['https://accounts.google.com.evil.example/', 'accounts.google.com.evil.example'],
    ['https://myaccount.google.com/', 'myaccount.google.com'],
    ['https://google.com/', 'google.com'],
  ])('keeps other Google hosts external: %s', (url, host) => {
    expect(decideNavigation(url, true)).toEqual({ action: 'external', host });
  });

  it.each([
    ['https://youtube.com.evil.example/', 'youtube.com.evil.example'],
    ['https://evil.example/?next=youtube.com', 'evil.example'],
    ['https://evil.example#@m.youtube.com', 'evil.example'],
    ['https://music.youtube.com/', 'music.youtube.com'],
  ])('treats %s as external (%s)', (url, host) => {
    expect(decideNavigation(url, true)).toEqual({ action: 'external', host });
  });

  it.each([
    ['http://m.youtube.com/', 'not-https'],
    ['javascript:void(0)', 'scheme'],
    ['intent://watch?v=x#Intent;scheme=vnd.youtube;end', 'scheme'],
    ['vnd.youtube://watch?v=x', 'scheme'],
    ['file:///etc/hosts', 'scheme'],
    ['data:text/html,hi', 'scheme'],
    ['about:blank', 'scheme'],
    ['https://user@m.youtube.com/', 'credentials'],
    ['https://m.youtube.com:444/', 'port'],
    ['not a url', 'malformed'],
    ['https://M.YOUTUBE.COM/', 'malformed'],
  ])('denies %s (%s)', (url, reason) => {
    expect(decideNavigation(url, true)).toEqual({ action: 'deny', reason });
  });
});

describe('decideNavigation (sub-frame)', () => {
  it.each([
    'https://www.youtube.com/embed/x',
    'https://ads.example/frame',
    'about:blank',
    'about:srcdoc',
  ])('allows %s', (url) => {
    expect(decideNavigation(url, false)).toEqual({ action: 'allow' });
  });

  it.each(['intent://x#Intent;end', 'http://insecure.example/', 'javascript:1', 'about:blank#x'])(
    'denies %s',
    (url) => {
      expect(decideNavigation(url, false)).toEqual({ action: 'deny', reason: 'scheme' });
    },
  );
});

describe('reported pages (M6.3)', () => {
  it('classifies the area of a reported top-level page', () => {
    expect(pageArea('https://m.youtube.com/watch?v=abc')).toBe('youtube');
    expect(pageArea('https://accounts.google.com/v3/signin')).toBe('auth');
    expect(pageArea('https://evil.example/')).toBeNull();
    expect(pageArea('about:blank')).toBeNull();
  });

  it('flags only web pages that the policy would not load', () => {
    expect(isUnauthorizedPage('https://evil.example/')).toBe(true);
    expect(isUnauthorizedPage('https://m.youtube.com.evil.example/')).toBe(true);
    expect(isUnauthorizedPage('http://m.youtube.com/')).toBe(true);
    expect(isUnauthorizedPage('HTTPS://evil.example/')).toBe(true);
    expect(isUnauthorizedPage('https://user@m.youtube.com/')).toBe(true);
    expect(isUnauthorizedPage('https://m.youtube.com/watch?v=abc')).toBe(false);
    expect(isUnauthorizedPage('https://accounts.youtube.com/accounts/SetSID')).toBe(false);
    expect(isUnauthorizedPage('about:blank')).toBe(false);
    expect(isUnauthorizedPage('data:text/html,x')).toBe(false);
  });
});
