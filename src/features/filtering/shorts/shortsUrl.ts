import { decideNavigation } from '@/features/browser/navigation/urlPolicy';

/**
 * Shorts route classification (Y05). Rules follow what the mobile website actually serves
 * (docs/research/m2-shorts-investigation.md):
 * - The first path segment `shorts` opens the Shorts player or feed. The server treats it
 *   case-insensitively and percent-decoded (`/SHORTS/x`, `/%73horts/x` redirect to `/shorts/x`).
 * - `/@handle/shorts`, `/channel/<id>/shorts`, `/c/<name>/shorts` and `/user/<name>/shorts` open a
 *   channel's Shorts gallery.
 * Only path segments are compared; query strings, fragments and titles are never used, so ordinary
 * videos (`/watch?v=...`, even with "short" in a parameter) are not affected.
 *
 * The page script (`script/pageScript.ts`) contains a JavaScript copy of `classifyShortsPath`;
 * tests keep the two in step.
 */

export type ShortsRouteKind = 'player' | 'channel-tab';

export type ShortsClassification =
  { readonly isShorts: true; readonly kind: ShortsRouteKind } | { readonly isShorts: false };

const NOT_SHORTS: ShortsClassification = { isShorts: false };
const CHANNEL_PREFIXES: readonly string[] = ['channel', 'c', 'user'];

/** Decodes `%XX` escapes byte by byte (enough for ASCII comparison; never throws). */
function decodeEscapes(segment: string): string {
  return segment.replace(/%([0-9a-fA-F]{2})/g, (_match, hex: string) =>
    String.fromCharCode(parseInt(hex, 16)),
  );
}

/**
 * Lowercased, decoded path segments of a path that may carry a query or fragment. Empty and `.`
 * segments are dropped and `..` removes the previous segment, as a server would resolve them.
 */
export function pathSegments(pathWithQuery: string): string[] {
  const end = pathWithQuery.search(/[?#]/);
  const path = end === -1 ? pathWithQuery : pathWithQuery.slice(0, end);
  const segments: string[] = [];
  for (const raw of path.split('/')) {
    const segment = decodeEscapes(raw).toLowerCase();
    if (segment === '' || segment === '.') {
      continue;
    }
    if (segment === '..') {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return segments;
}

/** Classifies the path part of a YouTube content URL. */
export function classifyShortsPath(pathWithQuery: string): ShortsClassification {
  const [first, second, third] = pathSegments(pathWithQuery);
  if (first === 'shorts') {
    return { isShorts: true, kind: 'player' };
  }
  if (first !== undefined && first.startsWith('@') && second === 'shorts') {
    return { isShorts: true, kind: 'channel-tab' };
  }
  if (first !== undefined && CHANNEL_PREFIXES.includes(first) && third === 'shorts') {
    return { isShorts: true, kind: 'channel-tab' };
  }
  return NOT_SHORTS;
}

/**
 * Classifies a top-level URL. Only URLs the browser policy loads as YouTube content can be Shorts
 * routes; everything else (sign-in, external, denied) is not this module's concern.
 */
export function classifyShortsUrl(url: string): ShortsClassification {
  const decision = decideNavigation(url, true);
  if (decision.action !== 'allow' || decision.area !== 'youtube') {
    return NOT_SHORTS;
  }
  const afterScheme = url.slice('https://'.length);
  const pathStart = afterScheme.search(/[/?#]/);
  return pathStart === -1 ? NOT_SHORTS : classifyShortsPath(afterScheme.slice(pathStart));
}

/** True when `url` is an approved YouTube content page (the only place filtering may run). */
export function isFilterablePage(url: string): boolean {
  const decision = decideNavigation(url, true);
  return decision.action === 'allow' && decision.area === 'youtube';
}
