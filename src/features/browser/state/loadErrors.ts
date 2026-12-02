/**
 * Maps native WebView load failures to user-facing error kinds. Only the code and domain are used;
 * the failing URL and the native description are never shown or logged (they can contain query
 * strings and account data).
 */

export type BrowserErrorKind =
  'network' | 'timeout' | 'secure-connection' | 'http' | 'renderer' | 'unknown';

export interface BrowserError {
  readonly kind: BrowserErrorKind;
  /** HTTP status, only for kind 'http'. */
  readonly status?: number;
}

export interface NativeLoadError {
  readonly code: number;
  /** iOS error domain. Android does not report a domain. */
  readonly domain?: string;
}

// NSURLErrorDomain (iOS).
const IOS_URL_ERRORS: ReadonlyMap<number, BrowserErrorKind | 'ignore'> = new Map([
  [-999, 'ignore'], // NSURLErrorCancelled: navigation replaced or cancelled
  [-1001, 'timeout'], // TimedOut
  [-1003, 'network'], // CannotFindHost
  [-1004, 'network'], // CannotConnectToHost
  [-1005, 'network'], // NetworkConnectionLost
  [-1009, 'network'], // NotConnectedToInternet
  [-1018, 'network'], // InternationalRoamingOff
  [-1020, 'network'], // DataNotAllowed
]);

// WebKitErrorDomain (iOS): 102 = frame load interrupted (for example a navigation the app's policy
// declined), 204 = plug-in handled load (media). Neither is a page failure.
const IOS_WEBKIT_IGNORED: ReadonlySet<number> = new Set([102, 204]);

// android.webkit.WebViewClient ERROR_* constants.
const ANDROID_ERRORS: ReadonlyMap<number, BrowserErrorKind> = new Map([
  [-2, 'network'], // ERROR_HOST_LOOKUP (also reported when offline)
  [-6, 'network'], // ERROR_CONNECT
  [-7, 'network'], // ERROR_IO
  [-8, 'timeout'], // ERROR_TIMEOUT
  [-11, 'secure-connection'], // ERROR_FAILED_SSL_HANDSHAKE
]);

/** Returns the error kind to show, or 'ignore' for failures that are not page errors. */
export function classifyLoadError(error: NativeLoadError): BrowserErrorKind | 'ignore' {
  const { code, domain } = error;
  if (domain === undefined || domain === '') {
    return ANDROID_ERRORS.get(code) ?? 'unknown';
  }
  if (domain === 'NSURLErrorDomain') {
    // -1200 ... -1206 and -2000: TLS/certificate failures. Never offer a bypass.
    if ((code <= -1200 && code >= -1206) || code === -2000) {
      return 'secure-connection';
    }
    return IOS_URL_ERRORS.get(code) ?? 'unknown';
  }
  if (domain === 'WebKitErrorDomain' && IOS_WEBKIT_IGNORED.has(code)) {
    return 'ignore';
  }
  return 'unknown';
}

/** Main-frame HTTP status codes that replace the page with the app's error view. */
export function isBlockingHttpStatus(status: number): boolean {
  // The website renders its own 4xx pages; server errors get the native retry view.
  return status >= 500 && status <= 599;
}
