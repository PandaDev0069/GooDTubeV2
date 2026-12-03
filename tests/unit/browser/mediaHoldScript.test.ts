import { JSDOM } from 'jsdom';

import { MEDIA_HOLD_SCRIPT } from '@/features/browser/navigation/mediaHoldScript';

// jsdom's public dispatchEvent always marks events as untrusted; its internal dispatch is used to
// stand in for a real touch by the user (test only).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const jsdomUtils = require('jsdom/lib/jsdom/living/generated/utils.js') as {
  implForWrapper(wrapper: unknown): {
    isTrusted: boolean;
    _dispatch(event: unknown): boolean;
  };
};

function page(url: string) {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
    url,
    runScripts: 'outside-only',
  });
  const { window } = dom;
  let pauses = 0;
  window.HTMLMediaElement.prototype.pause = function pause() {
    pauses += 1;
  };
  const video = window.document.createElement('video');
  window.document.body.append(video);
  return {
    window,
    inject: () => window.eval(MEDIA_HOLD_SCRIPT),
    play: () => video.dispatchEvent(new window.Event('play')),
    pauses: () => pauses,
    touch: (trusted: boolean) => {
      const event = new window.Event('pointerdown', { bubbles: true });
      if (trusted) {
        const impl = jsdomUtils.implForWrapper(event);
        impl.isTrusted = true;
        jsdomUtils.implForWrapper(video)._dispatch(impl);
      } else {
        video.dispatchEvent(event);
      }
    },
    close: () => window.close(),
  };
}

describe('media hold after the background (M6.1)', () => {
  it('pauses media that starts before the user touches the page', () => {
    const p = page('https://m.youtube.com/watch?v=abcdefghijk');
    p.inject();
    p.play();
    p.play();
    expect(p.pauses()).toBe(2);
    p.close();
  });

  it('ignores events dispatched by page scripts', () => {
    const p = page('https://m.youtube.com/watch?v=abcdefghijk');
    p.inject();
    p.touch(false);
    p.play();
    expect(p.pauses()).toBe(1);
    p.close();
  });

  it('lets the website play normally after the first real touch', () => {
    const p = page('https://m.youtube.com/watch?v=abcdefghijk');
    p.inject();
    p.touch(true);
    p.play();
    expect(p.pauses()).toBe(0);
    p.close();
  });

  it('does nothing on sign-in and other pages', () => {
    for (const url of ['https://accounts.google.com/v3/signin', 'https://example.com/']) {
      const p = page(url);
      p.inject();
      p.play();
      expect(p.pauses()).toBe(0);
      expect(Object.keys(p.window)).not.toContain('__goodtubeMediaHold');
      p.close();
    }
  });

  it('installs once when injected twice', () => {
    const p = page('https://www.youtube.com/watch?v=abcdefghijk');
    p.inject();
    p.inject();
    p.play();
    expect(p.pauses()).toBe(1);
    p.close();
  });
});
