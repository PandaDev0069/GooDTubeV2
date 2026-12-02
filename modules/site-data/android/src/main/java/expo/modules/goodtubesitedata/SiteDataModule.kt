package expo.modules.goodtubesitedata

import android.webkit.CookieManager
import android.webkit.WebStorage
import androidx.webkit.WebStorageCompat
import androidx.webkit.WebViewFeature
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Clears the website data of this app's Android System WebView (Y04 "clear site data") with the
 * public AndroidX API `WebStorageCompat.deleteBrowsingData`, which deletes the network cache,
 * cookies and all JavaScript-readable storage (including Cache Storage) of the default profile.
 *
 * The older platform calls (`WebStorage.deleteAllData`, `CookieManager.removeAllCookies`,
 * `WebView.clearCache`) were measured to leave Cache Storage behind, so they are not used as a
 * fallback: where the WebView lacks DELETE_BROWSING_DATA the module reports itself unsupported
 * and the app shows that clearing is unavailable instead of performing an incomplete reset.
 *
 * Nothing is read: no cookie names or values, origins or URLs are returned or logged. Data of
 * other browsers and of the Google account itself is not affected.
 */
class SiteDataModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoodTubeSiteData")

    Function("isSupported") {
      WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA)
    }

    AsyncFunction("clearAllAsync") { promise: Promise ->
      if (!WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA)) {
        promise.reject(UnsupportedException())
      } else {
        WebStorageCompat.deleteBrowsingData(WebStorage.getInstance()) {
          // Persist the cookie deletion so it survives a process restart.
          CookieManager.getInstance().flush()
          promise.resolve(null)
        }
      }
    }.runOnQueue(Queues.MAIN)
  }
}

private class UnsupportedException :
  CodedException("This WebView cannot delete all browsing data (DELETE_BROWSING_DATA).")
