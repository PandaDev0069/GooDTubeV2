package expo.modules.goodtubewebviewguard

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
 * Nothing is read from the pages: no URLs, titles or content are inspected or logged.
 */
class WebViewGuardModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoodTubeWebViewGuard")

    Function("isActive") { true }

    OnActivityEntersBackground {
      val root = appContext.currentActivity?.window?.decorView ?: return@OnActivityEntersBackground
      val webViews = mutableListOf<WebView>()
      collectWebViews(root, webViews)
      for (webView in webViews) {
        webView.stopLoading()
        webView.loadUrl(BLANK)
      }
      Log.i(TAG, "background: unloaded ${webViews.size} WebView page(s)")
    }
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
  }
}
