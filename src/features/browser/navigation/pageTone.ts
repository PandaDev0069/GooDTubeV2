import { pathSegments } from '@/features/filtering/shorts/shortsUrl';

import { parseHttpsUrl, pageArea } from './urlPolicy';

/**
 * Background tone of the website page, used only for the native areas around the WebView (status
 * bar strip and landscape side bands), so they do not frame the page in white (M7.2). Nothing is
 * read from or changed in the page: the tone comes from the URL the WebView reports.
 * - `dark`: the mobile website draws its watch page dark in both themes (observed on Android,
 *   WebView 145, 2026-12-03, M7.0 audit problem 5).
 * - `system`: every other page follows the system theme like the app.
 */
export type PageTone = 'dark' | 'system';

/** Background of the website's dark theme and of its watch page (sampled from screenshots). */
export const WEBSITE_DARK_BACKGROUND = '#0F0F0F';
/** Background of the website's light theme. */
export const WEBSITE_LIGHT_BACKGROUND = '#FFFFFF';

export function pageTone(url: string): PageTone {
  if (pageArea(url) !== 'youtube') {
    return 'system';
  }
  const parsed = parseHttpsUrl(url);
  if (!parsed.ok) {
    return 'system';
  }
  return pathSegments(parsed.path)[0] === 'watch' ? 'dark' : 'system';
}

/**
 * Color of the native areas next to the page: the website's own background for the tone and the
 * system scheme, so the page meets the edges of the screen without a seam.
 */
export function websiteBackground(tone: PageTone, scheme: 'light' | 'dark'): string {
  return tone === 'dark' || scheme === 'dark' ? WEBSITE_DARK_BACKGROUND : WEBSITE_LIGHT_BACKGROUND;
}
