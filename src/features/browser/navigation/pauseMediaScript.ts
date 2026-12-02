import { YOUTUBE_HOSTS } from './urlPolicy';

/**
 * Pauses website audio and video when the Watch screen loses focus (the WebView stays mounted
 * behind the Usage and Settings screens). A fixed, app-defined script, run only on approved
 * YouTube hosts. This is a courtesy, not enforcement: blocking (M5) unmounts the WebView and never
 * relies on the page (CLAUDE.md well-being rules).
 */
export const PAUSE_MEDIA_SCRIPT = `(function () {
  try {
    var hosts = ${JSON.stringify(YOUTUBE_HOSTS)};
    if (location.protocol !== 'https:' || hosts.indexOf(location.hostname) < 0) return;
    var media = document.querySelectorAll('video, audio');
    for (var i = 0; i < media.length; i++) media[i].pause();
  } catch (e) {}
})();
true;`;
