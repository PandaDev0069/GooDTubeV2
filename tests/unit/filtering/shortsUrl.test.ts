import {
  classifyShortsPath,
  classifyShortsUrl,
  isFilterablePage,
  pathSegments,
} from '@/features/filtering/shorts/shortsUrl';

describe('classifyShortsUrl: Shorts routes (observed on m.youtube.com)', () => {
  it.each([
    ['https://m.youtube.com/shorts/aaaaaaaaaa1', 'player'],
    ['https://www.youtube.com/shorts/aaaaaaaaaa1?feature=share', 'player'],
    ['https://youtube.com/shorts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/shorts/', 'player'],
    ['https://m.youtube.com/shorts', 'player'],
    ['https://m.youtube.com/shorts?v=aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/shorts#x', 'player'],
    ['https://m.youtube.com/SHORTS/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/Shorts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/%73horts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/%53HORTS/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/shorts/aaaaaaaaaa1/', 'player'],
    ['https://m.youtube.com//shorts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/./shorts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/watch/../shorts/aaaaaaaaaa1', 'player'],
    ['https://m.youtube.com/@handle/shorts', 'channel-tab'],
    ['https://m.youtube.com/@handle/shorts/', 'channel-tab'],
    ['https://m.youtube.com/@handle/shorts?view=0', 'channel-tab'],
    ['https://m.youtube.com/@handle/SHORTS', 'channel-tab'],
    ['https://m.youtube.com/channel/UCaaaaaaaaaaaaaaaaaaaaaa/shorts', 'channel-tab'],
    ['https://m.youtube.com/c/name/shorts', 'channel-tab'],
    ['https://m.youtube.com/user/name/shorts', 'channel-tab'],
  ])('%s is a Shorts route (%s)', (url, kind) => {
    expect(classifyShortsUrl(url)).toEqual({ isShorts: true, kind });
  });
});

describe('classifyShortsUrl: ordinary pages are never Shorts (false positives)', () => {
  it.each([
    'https://m.youtube.com/',
    'https://m.youtube.com/watch?v=aaaaaaaaaa1',
    // A Short opened by its watch URL plays in the normal player (no redirect observed).
    'https://m.youtube.com/watch?v=aaaaaaaaaa1&feature=shorts',
    'https://m.youtube.com/watch?v=shorts',
    'https://m.youtube.com/results?search_query=shorts',
    'https://m.youtube.com/results?search_query=%2Fshorts%2F',
    'https://m.youtube.com/watch?v=x#/shorts/y',
    'https://m.youtube.com/feed/shorts',
    'https://m.youtube.com/hashtag/shorts',
    'https://m.youtube.com/reel/aaaaaaaaaa1',
    'https://m.youtube.com/shortsfeed',
    'https://m.youtube.com/my-shorts',
    'https://m.youtube.com/@shorts',
    'https://m.youtube.com/@shorts/videos',
    'https://m.youtube.com/@handle/videos',
    'https://m.youtube.com/channel/shorts',
    'https://m.youtube.com/c/shorts',
    'https://m.youtube.com/playlist?list=shorts',
    'https://m.youtube.com/watch?v=aaaaaaaaaa1&list=PLshorts',
  ])('%s', (url) => {
    expect(classifyShortsUrl(url)).toEqual({ isShorts: false });
  });
});

describe('classifyShortsUrl: deceptive and non-YouTube URLs are not this module’s Shorts', () => {
  it.each([
    'https://evil.example/shorts/aaaaaaaaaa1',
    'https://m.youtube.com.evil.example/shorts/aaaaaaaaaa1',
    'https://evil.example/?next=https://m.youtube.com/shorts/x',
    'https://evil.example#@m.youtube.com/shorts/x',
    'https://user@m.youtube.com/shorts/x',
    'https://m.youtube.com:443/shorts/x',
    'http://m.youtube.com/shorts/x',
    'https://M.YOUTUBE.COM/shorts/x',
    'https://accounts.google.com/shorts',
    'javascript:location="/shorts/x"',
    '',
  ])('%s', (url) => {
    // These never load in-app at all (the browser policy denies them or sends them out).
    expect(classifyShortsUrl(url)).toEqual({ isShorts: false });
  });
});

describe('pathSegments', () => {
  it('drops query and fragment, decodes escapes once, lowercases', () => {
    expect(pathSegments('/A%2Fb/%2573/C?d=/shorts#/shorts')).toEqual(['a/b', '%73', 'c']);
  });

  it('never throws on malformed escapes', () => {
    expect(pathSegments('/%E0%A4%A/%zz/shorts')).toEqual([
      String.fromCharCode(0xe0) + String.fromCharCode(0xa4) + '%a',
      '%zz',
      'shorts',
    ]);
  });

  it('resolves dot segments', () => {
    expect(pathSegments('/a/./b/../../shorts/x')).toEqual(['shorts', 'x']);
  });
});

describe('classifyShortsPath', () => {
  it('ignores a shorts segment in the wrong position', () => {
    expect(classifyShortsPath('/watch/shorts')).toEqual({ isShorts: false });
    expect(classifyShortsPath('/@a/b/shorts')).toEqual({ isShorts: false });
    expect(classifyShortsPath('/channel/x/y/shorts')).toEqual({ isShorts: false });
  });
});

describe('isFilterablePage', () => {
  it.each([
    ['https://m.youtube.com/', true],
    ['https://www.youtube.com/watch?v=x', true],
    ['https://accounts.google.com/ServiceLogin', false],
    ['https://accounts.youtube.com/x', false],
    ['https://evil.example/', false],
    ['about:blank', false],
  ])('%s → %s', (url, expected) => {
    expect(isFilterablePage(url)).toBe(expected);
  });
});
