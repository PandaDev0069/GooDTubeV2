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
  /** Set only with `hideOpenAppButton`: the script then marks `<html>` on watch pages. */
  readonly watch: { readonly attribute: string; readonly path: string } | null;
}

export interface FilterScriptOptions {
  /** iOS only (ADR-052): hide the website's "Open App" button on watch pages. */
  readonly hideOpenAppButton?: boolean;
}

export function pageScriptConfig(
  rules: ShortsRuleSet = SHORTS_RULES,
  options: FilterScriptOptions = {},
): PageScriptConfig {
  const hideOpenApp = options.hideOpenAppButton === true;
  const stylesheet = buildStylesheet(rules);
  return {
    version: rules.version,
    hosts: YOUTUBE_HOSTS,
    rules,
    stylesheet: hideOpenApp ? `${stylesheet}\n${openAppButtonStylesheet()}` : stylesheet,
    hiddenAttribute: HIDDEN_ATTRIBUTE,
    blockedAttribute: BLOCKED_ATTRIBUTE,
    watch: hideOpenApp ? { attribute: WATCH_ATTRIBUTE, path: WATCH_PATH } : null,
  };
}

/**
 * The complete script for `injectedJavaScriptBeforeContentLoaded` and re-injection. The config is
 * static app data (no website or user input), embedded as JSON. A trailing `true;` keeps iOS from
 * reporting the script's completion value.
 */
export function buildFilterScript(
  rules: ShortsRuleSet = SHORTS_RULES,
  options: FilterScriptOptions = {},
): string {
  const config = JSON.stringify(pageScriptConfig(rules, options));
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
