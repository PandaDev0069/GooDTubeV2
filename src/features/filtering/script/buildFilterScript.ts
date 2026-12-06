import { YOUTUBE_HOSTS } from '@/features/browser/navigation/urlPolicy';

import { openAppButtonStylesheet, WATCH_ATTRIBUTE, WATCH_PATH } from '../cosmetic/openAppButton';
import {
  BLOCKED_ATTRIBUTE,
  buildStylesheet,
  HIDDEN_ATTRIBUTE,
  SHORTS_RULES,
  type ShortsRuleSet,
} from '../shorts/rules';
import { PAGE_SCRIPT_SOURCE } from './pageScript';

const PLACEHOLDER = '__GOODTUBE_CONFIG__';

export interface PageScriptConfig {
  readonly version: string;
  readonly hosts: readonly string[];
  readonly rules: ShortsRuleSet;
  readonly stylesheet: string;
  readonly hiddenAttribute: string;
  readonly blockedAttribute: string;
  /** The script marks `<html>` with `attribute` on `path`, for the Open App rule (ADR-052). */
  readonly watch: { readonly attribute: string; readonly path: string };
}

export function pageScriptConfig(rules: ShortsRuleSet = SHORTS_RULES): PageScriptConfig {
  return {
    version: rules.version,
    hosts: YOUTUBE_HOSTS,
    rules,
    stylesheet: `${buildStylesheet(rules)}\n${openAppButtonStylesheet()}`,
    hiddenAttribute: HIDDEN_ATTRIBUTE,
    blockedAttribute: BLOCKED_ATTRIBUTE,
    watch: { attribute: WATCH_ATTRIBUTE, path: WATCH_PATH },
  };
}

/**
 * The complete script for `injectedJavaScriptBeforeContentLoaded` and re-injection. The config is
 * static app data (no website or user input), embedded as JSON. A trailing `true;` keeps iOS from
 * reporting the script's completion value.
 */
export function buildFilterScript(rules: ShortsRuleSet = SHORTS_RULES): string {
  const config = JSON.stringify(pageScriptConfig(rules));
  return `${PAGE_SCRIPT_SOURCE.replace(PLACEHOLDER, () => config)}\ntrue;`;
}

/**
 * Pauses all media in the current document, only on an approved YouTube host. Used by the app
 * while it leaves a Shorts route, in addition to the page script's own guard.
 */
export function buildPauseScript(): string {
  const hosts = JSON.stringify(YOUTUBE_HOSTS);
  return `(function(){try{if(location.protocol!=='https:'||${hosts}.indexOf(location.hostname)===-1){return;}var m=document.querySelectorAll('video, audio');for(var i=0;i<m.length;i++){try{m[i].pause();}catch(e){}}}catch(e){}})();true;`;
}
