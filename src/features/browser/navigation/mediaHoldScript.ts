import { YOUTUBE_HOSTS } from './urlPolicy';

/** Events that end the hold: the first real touch, click or key press in the page. */
const RELEASE_EVENTS = ['pointerdown', 'touchstart', 'mousedown', 'keydown'] as const;

/**
 * Document-start script for the WebView that the app creates when it returns from the background
 * (M6.1). The website starts the reopened page's video on its own (muted, since the new document
 * has had no user gesture). This script pauses every audio or video element that starts before the
 * user first touches the page or presses a key there; from then on the website behaves normally.
 *
 * - Only in the top-level document of an approved YouTube host; it does nothing on sign-in pages.
 * - Only trusted (user-generated) events end the hold; events dispatched by page scripts do not.
 * - A courtesy for the user, not enforcement: access decisions never depend on page scripts.
 * - `window.__goodtubeMediaHold` (not enumerable) exposes counts for development diagnostics.
 */
export const MEDIA_HOLD_SCRIPT = `(function () {
  try {
    if (window.top !== window.self) { return; }
    if (location.protocol !== 'https:' || ${JSON.stringify(YOUTUBE_HOSTS)}.indexOf(location.hostname) === -1) { return; }
    if (window.__goodtubeMediaHold) { return; }
    var state = { held: true, paused: 0 };
    var releaseEvents = ${JSON.stringify(RELEASE_EVENTS)};
    function onPlay(event) {
      var media = event.target;
      if (state.held && media && typeof media.pause === 'function') {
        state.paused += 1;
        try { media.pause(); } catch (e) { /* ignore */ }
      }
    }
    function release(event) {
      if (!event.isTrusted) { return; }
      state.held = false;
      for (var i = 0; i < releaseEvents.length; i++) {
        window.removeEventListener(releaseEvents[i], release, true);
      }
      document.removeEventListener('play', onPlay, true);
    }
    for (var i = 0; i < releaseEvents.length; i++) {
      window.addEventListener(releaseEvents[i], release, true);
    }
    // Media events do not bubble; a capturing listener on the document sees every element's play.
    document.addEventListener('play', onPlay, true);
    Object.defineProperty(window, '__goodtubeMediaHold', { value: state, configurable: true, enumerable: false });
  } catch (e) { /* the page keeps working without the hold */ }
})();
true;`;
