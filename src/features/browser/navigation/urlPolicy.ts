/**
 * Top-level navigation policy for the embedded website (docs/02-architecture.md, "Browser subsystem").
 *
 * React Native's built-in `URL` is regex based and not WHATWG compliant (for example it reports
 * `m.youtube.com` as the host of `https://evil.example#@m.youtube.com`). This module therefore does
 * not use it. Instead it accepts only the canonical form in which Chromium and WebKit serialize
 * HTTPS URLs and rejects everything else, so any input that could be parsed differently by the
 * WebView is denied rather than guessed. Unit tests compare accepted hosts with Node's WHATWG URL.
 */

/** Hosts whose pages load inside the app. Exact, lowercase matches only; no wildcards. */
export const YOUTUBE_HOSTS: readonly string[] = ['m.youtube.com', 'www.youtube.com', 'youtube.com'];

/**
 * Hosts of the website's own Google sign-in flow (M1.4). They load in-app so the official website
 * sign-in can be tested. The app reads no data there and never re-injects scripts there; the
 * platform evaluates the document-start Shorts script on every top-level page, and that script
 * exits at its first statement on these hosts. Additional hosts are added only after they are
 * observed in the real flow.
 */
export const AUTH_HOSTS: readonly string[] = ['accounts.google.com', 'accounts.youtube.com'];

/** Content pages vs. sign-in pages; later layers (filtering) must never touch 'auth'. */
export type AllowedArea = 'youtube' | 'auth';

export const HOME_URL = 'https://m.youtube.com/';

export type ParseFailure = 'not-https' | 'malformed' | 'credentials' | 'port';

export type ParsedHttpsUrl =
  | { readonly ok: true; readonly host: string; readonly path: string }
  | { readonly ok: false; readonly reason: ParseFailure };

export type DenyReason = ParseFailure | 'scheme';

export type NavigationDecision =
  /** `area` is set for top-frame pages only; sub-frames are page resources without an area. */
  | { readonly action: 'allow'; readonly area?: AllowedArea }
  /** HTTPS page on a host outside the allowlist: never loaded in-app; may be offered externally. */
  | { readonly action: 'external'; readonly host: string }
  | { readonly action: 'deny'; readonly reason: DenyReason };

const HTTPS_PREFIX = 'https://';
// Canonical (already lowercased, ASCII/punycode) DNS name: labels of [a-z0-9-], no empty labels,
// no leading/trailing hyphen, no trailing dot.
const HOST_LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const HOST_PATTERN = new RegExp(`^${HOST_LABEL}(?:\\.${HOST_LABEL})*$`);
// C0 controls, space, DEL, and backslash (which WHATWG treats as "/" in special URLs).
const FORBIDDEN_CHARACTERS = /[\u0000- \u007f\\]/;
const MAX_URL_LENGTH = 8192;

/** Parses an absolute HTTPS URL in canonical form. Anything else fails closed. */
export function parseHttpsUrl(raw: string): ParsedHttpsUrl {
  if (raw.length === 0 || raw.length > MAX_URL_LENGTH || FORBIDDEN_CHARACTERS.test(raw)) {
    return { ok: false, reason: 'malformed' };
  }
  if (!raw.startsWith(HTTPS_PREFIX)) {
    return { ok: false, reason: 'not-https' };
  }
  const rest = raw.slice(HTTPS_PREFIX.length);
  const authorityEnd = rest.search(/[/?#]/);
  const authority = authorityEnd === -1 ? rest : rest.slice(0, authorityEnd);
  const path = authorityEnd === -1 ? '/' : rest.slice(authorityEnd);

  if (authority.includes('@')) {
    return { ok: false, reason: 'credentials' };
  }
  if (authority.includes(':')) {
    // An explicit port ("host:443" included: canonical serialization omits the default port).
    // Anything else with a colon (IPv6 literals) is not a canonical DNS host.
    return { ok: false, reason: /^[^:]+:\d*$/.test(authority) ? 'port' : 'malformed' };
  }
  if (!HOST_PATTERN.test(authority) || /^[0-9.]+$/.test(authority)) {
    // Rejects empty, uppercase, percent-encoded, IPv4/IPv6 literals and non-canonical hosts.
    return { ok: false, reason: 'malformed' };
  }
  return { ok: true, host: authority, path };
}

const SUBFRAME_ALLOWED = /^(?:https:\/\/|about:blank$|about:srcdoc$)/;

/**
 * Decides whether the WebView may load `url`.
 *
 * `isTopFrame` is reported by iOS. Android does not report it (Android only asks for main-frame
 * navigations and non-HTTP sub-frame schemes), so callers pass `true` when it is missing, which is
 * the stricter choice. Sub-frames (embedded players, ads, sign-in widgets) are page resources, not
 * navigations of the app: they may load over HTTPS from any host, but never use other schemes.
 */
export function decideNavigation(url: string, isTopFrame: boolean): NavigationDecision {
  if (!isTopFrame) {
    return SUBFRAME_ALLOWED.test(url) ? { action: 'allow' } : { action: 'deny', reason: 'scheme' };
  }
  const parsed = parseHttpsUrl(url);
  if (!parsed.ok) {
    if (parsed.reason === 'not-https' && !/^http:/i.test(url)) {
      return { action: 'deny', reason: 'scheme' };
    }
    return { action: 'deny', reason: parsed.reason };
  }
  if (YOUTUBE_HOSTS.includes(parsed.host)) {
    return { action: 'allow', area: 'youtube' };
  }
  if (AUTH_HOSTS.includes(parsed.host)) {
    return { action: 'allow', area: 'auth' };
  }
  return { action: 'external', host: parsed.host };
}

/**
 * The area of a top-level page the WebView reports: `youtube`, `auth`, or `null` for anything the
 * policy would not load (including `about:blank` and other schemes).
 */
export function pageArea(url: string): AllowedArea | null {
  const decision = decideNavigation(url, true);
  return decision.action === 'allow' ? (decision.area ?? null) : null;
}

/**
 * True for a top-level web page that the policy does not allow in the app. Android loads a
 * top-level page when the JavaScript decision takes longer than 250 ms (react-native-webview
 * 14.0.1 fails open), so the browser checks every reported page again and leaves such a page.
 * Other schemes (for example `about:blank` from the background guard) are not web pages.
 */
export function isUnauthorizedPage(url: string): boolean {
  return /^https?:/i.test(url) && decideNavigation(url, true).action !== 'allow';
}
