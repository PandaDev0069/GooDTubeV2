package expo.modules.goodtubewebviewguard

import android.net.Uri
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Background playback prevention (M5.3, ADR-012). When the activity leaves the foreground, every
 * WebView in it loads `about:blank`, which unloads the website document and with it all page audio
 * and video, whatever the page itself does (for example an account with background play).
 *
 * This runs natively in the activity's pause callback. React Native's renderer stops applying view
 * changes while the activity is paused, so the JavaScript-side unmount of the WebView only takes
 * effect when the app returns; that unmount then replaces this blanked instance with a new WebView
 * at the last allowed page. Cookies and website storage are not touched, so sign-in is kept.
 *
 * Exception (M6.3): a WebView showing a Google sign-in page is left as it is, so a sign-in that
 * needs another app (an authenticator, a message with a code) can continue on return. Sign-in pages
 * play no media; the JavaScript side keeps that page too and covers it until access is confirmed.
 * The hosts must match `AUTH_HOSTS` in src/features/browser/navigation/urlPolicy.ts (a unit test
 * compares them).
 *
 * Only `WebView` instances are touched; the app has no other WebView than the Watch browser.
 * Nothing is logged but counts: no URLs, titles or content.
 */
class WebViewGuardModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoodTubeWebViewGuard")

    Function("isActive") { true }

    OnActivityEntersBackground {
      val root = appContext.currentActivity?.window?.decorView ?: return@OnActivityEntersBackground
      val webViews = mutableListOf<WebView>()
      collectWebViews(root, webViews)
      var kept = 0
      for (webView in webViews) {
        if (isSignInPage(webView.url)) {
          kept += 1
          continue
        }
        webView.stopLoading()
        webView.loadUrl(BLANK)
      }
      Log.i(TAG, "background: unloaded ${webViews.size - kept} WebView page(s), kept $kept sign-in page(s)")
    }
  }

  private fun isSignInPage(url: String?): Boolean {
    if (url == null) {
      return false
    }
    val uri = Uri.parse(url)
    return uri.scheme == "https" &&
      uri.userInfo == null &&
      uri.port == -1 &&
      uri.host in SIGN_IN_HOSTS
  }

  private fun collectWebViews(view: View, into: MutableList<WebView>) {
    if (view is WebView) {
      into.add(view)
      return
    }
    if (view is ViewGroup) {
      for (index in 0 until view.childCount) {
        collectWebViews(view.getChildAt(index), into)
      }
    }
  }

  private companion object {
    const val BLANK = "about:blank"
    const val TAG = "GooDTubeWebViewGuard"

    /** Exact hosts of the website's Google sign-in flow (AUTH_HOSTS in urlPolicy.ts). */
    val SIGN_IN_HOSTS = setOf("accounts.google.com", "accounts.youtube.com")
  }
}
