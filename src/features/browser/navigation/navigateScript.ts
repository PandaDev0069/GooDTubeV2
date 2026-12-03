import { YOUTUBE_HOSTS } from './urlPolicy';

/**
 * Navigates the current page to `url`, an already validated, allowed HTTPS URL. Used for website
 * requests to open a new window (iOS `onOpenWindow`): navigating the page keeps its history, sends
 * the request through the navigation policy again, and works when the same link is opened twice
 * (setting a `source` equal to the previous one is ignored by the WebView).
 *
 * A fixed, app-defined script: the URL is embedded as a JSON string, and the script does nothing
 * unless the current document is an approved YouTube page (never on sign-in or other pages).
 */
export function buildNavigateScript(url: string): string {
  const hosts = JSON.stringify(YOUTUBE_HOSTS);
  return `(function(){try{if(location.protocol!=='https:'||${hosts}.indexOf(location.hostname)===-1){return;}location.assign(${JSON.stringify(url)});}catch(e){}})();true;`;
}
