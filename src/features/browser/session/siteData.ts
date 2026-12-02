import { requireOptionalNativeModule } from 'expo';

/** The local Android module in `modules/site-data` (absent on iOS and in Expo Go). */
export interface SiteDataNativeModule {
  /** Whether the installed WebView can delete all browsing data (DELETE_BROWSING_DATA). */
  isSupported(): boolean;
  clearAllAsync(): Promise<unknown>;
}

export type SiteDataClearResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: 'unavailable' | 'failed' };

export interface SiteDataService {
  /** Whether this build can clear the WebView's website data. */
  readonly available: boolean;
  /** Deletes cookies, website storage and the HTTP cache of the app's WebView. */
  clearAll(): Promise<SiteDataClearResult>;
}

/**
 * Website data reset (Y04). Only builds that contain the native module, on a WebView that supports
 * complete deletion, can do it; elsewhere it reports `unavailable` instead of performing an
 * incomplete reset or pretending to succeed (M4.4). iOS would use
 * `WKWebsiteDataStore.default().removeData(ofTypes:modifiedSince:)`, which cannot be built or
 * verified without an Apple Developer membership (ADR-013), so no iOS code is shipped.
 */
export function createSiteDataService(
  native: SiteDataNativeModule | null = requireOptionalNativeModule<SiteDataNativeModule>(
    'GoodTubeSiteData',
  ),
): SiteDataService {
  const available = native !== null && isSupported(native);
  return {
    available,
    clearAll: async () => {
      if (native === null || !available) {
        return { ok: false, reason: 'unavailable' };
      }
      try {
        await native.clearAllAsync();
        return { ok: true };
      } catch {
        return { ok: false, reason: 'failed' };
      }
    },
  };
}

function isSupported(native: SiteDataNativeModule): boolean {
  try {
    return native.isSupported() === true;
  } catch {
    return false;
  }
}
