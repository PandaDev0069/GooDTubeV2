# M2.1 — Shorts on the mobile YouTube website (investigation)

Date: 2026-12-02. Engineer: implementation engineer (Claude Code). Status: signed-out surfaces observed on Android; signed-in surfaces and iOS observed later in M2.6 (see STATUS.md).

## Method
- Environment: Android emulator `Pixel_10_Pro_XL` (Android 17 / API 37), Android System WebView 145.0.7632.218, the app's debug development build. Pages were loaded in the app's own WebView.
- Inspection: the debug build enables WebView debugging (`webviewDebuggingEnabled={__DEV__}`). Read-only queries ran through the Chrome DevTools protocol over `adb forward`. The helper refuses to run on any page outside `m.youtube.com`, `www.youtube.com` and `youtube.com`, so it never ran on sign-in pages. Queries returned only element names, classes, counts, link shapes (video IDs replaced with `<id>`) and generic labels. No titles or screenshots are recorded here.
- Languages:
  - English: the device default (`en-US`).
  - Japanese: per-app language set to `ja-JP` (`adb shell cmd locale set-app-locales com.placeholder.goodtube --locales ja-JP`), which changes the WebView `Accept-Language`. The `hl=ja` URL parameter alone switched only the first page load, so it was not used.
- iOS: cannot be inspected from Windows (Safari Web Inspector needs a Mac). iPhone behavior is checked at runtime in M2.6.

## Routes (server behavior observed on m.youtube.com)
| Request path | Result | Classification |
|---|---|---|
| `/shorts/<id>` | Shorts player (`shorts-page`, `shorts-video`, `ytm-reel-player-overlay-renderer`); video starts playing | Shorts |
| `/shorts/` | Redirect to `/shorts/<other id>` (Shorts feed) | Shorts |
| `/shorts?v=<id>` | stays `/shorts` | Shorts |
| `/SHORTS/<id>`, `/Shorts/<id>`, `/%73horts/<id>` | Redirect to `/shorts/<id>` (first segment is case-insensitive and percent-decoded) | Shorts |
| `/shorts/<id>/`, `/shorts/<id>?si=x#t` | Redirect to `/shorts/<id>` (trailing slash and query dropped) | Shorts |
| `https://www.youtube.com/shorts/<id>?feature=share` (shared-link form) | Redirect to `m.youtube.com/shorts/<id>` | Shorts |
| `/@handle/shorts`, `/@handle/shorts/`, `/@handle/shorts?view=0` | Channel Shorts gallery (`ytm-rich-grid-renderer.is-shorts`) | Shorts (channel tab) |
| `/c/<name>/shorts`, `/user/<name>/shorts` | Channel Shorts gallery | Shorts (channel tab) |
| `/@handle/SHORTS` | No gallery (not served as the Shorts tab) | Blocked anyway (case-insensitive rule; no ordinary content expected) |
| `/watch?v=<shortId>`, `/watch?v=<shortId>&feature=shorts` | Normal watch player, no redirect | Not a Shorts route (see open question 1) |
| `/feed/shorts`, `/reel/<id>`, `/hashtag/shorts` | No Shorts player or gallery | Not a Shorts route (cards on these pages are handled by DOM rules) |

## Surfaces (DOM structure, signed out; English and Japanese identical unless noted)
| Surface | Shorts representation | Container to hide |
|---|---|---|
| Bottom navigation (all pages) | `ytm-pivot-bar-item-renderer` > `div.pivot-bar-item-tab.pivot-shorts` (label "Shorts" / "ショート"); no link, JavaScript navigation | `ytm-pivot-bar-item-renderer` containing `.pivot-shorts` |
| Bottom navigation without tab data (observed 2026-12-03, M6.5) | The tabs come from the `/youtubei/v1/guide` request, not the page data. When that request fails (seen after a network drop during a load; reproduced by blocking only that request), the website renders built-in tabs whose classes are their target ids: `div.pivot-bar-item-tab.shorts.pivot-bar-fallback-item` (Home `w2w`, Library `library`). The built-in Shorts tab opens the Shorts player | `ytm-pivot-bar-item-renderer` containing `.pivot-bar-item-tab.shorts` (added in rule version `2026.12.03-1`; before it, this tab stayed visible) |
| Home feed | Shelf: `ytm-rich-section-renderer` > `grid-shelf-view-model` > `ytm-shorts-lockup-view-model` > `a.reel-item-endpoint[href="/shorts/<id>"]`; header text "Shorts" / "ショート" | `ytm-rich-section-renderer` containing a Shorts lockup |
| Home feed, infinite scroll | Further shelves with the same structure (8 lockups after 8 scroll batches) | as above |
| Search results | `ytm-item-section-renderer` > `lazy-list` > `grid-shelf-view-model.item` > `ytm-shorts-lockup-view-model` (2 links per lockup) | `grid-shelf-view-model` containing a Shorts lockup |
| Search results, infinite scroll | Also single Shorts as ordinary-looking cards: `ytm-video-with-context-renderer` > `ytm-media-item` > `a[href="/shorts/<id>"]` | `ytm-video-with-context-renderer` whose link goes to `/shorts/` |
| Search filters | `ytm-search-filter-group-renderer` (All / Channels / Playlists; upload date). No Shorts filter observed | — |
| Watch page recommendations | `ytm-reel-shelf-renderer` (`.reel-shelf-header`, `.reel-shelf-items`) > `ytm-shorts-lockup-view-model`; not present on every load | `ytm-reel-shelf-renderer` |
| Channel page tabs | `yt-tab-group-shape` > `yt-tab-shape[role=tab][tab-title="Shorts"]` ("ショート" in Japanese); no link. The language-independent mapping is in `ytm-browse.data.contents.singleColumnBrowseResultsRenderer.tabs[i].tabRenderer` (`title` and `endpoint.commandMetadata.webCommandMetadata.url` ending in `/shorts`) | The `yt-tab-shape` whose title matches the data tab with a `/shorts` URL |
| Channel Shorts gallery | `ytm-rich-grid-renderer.is-shorts` > `ytm-rich-item-renderer.is-shorts` > `ytm-shorts-lockup-view-model` | Route blocked; items also hidden |
| Channel home/videos | Ordinary items are `ytm-compact-video-renderer` (no Shorts links observed) | — |
| Every page | Hidden `div#player-shorts-container` (player mount point) | Not hidden (empty; route rules cover the player) |
| Signed-in Home and Subscriptions (observed 2026-12-02, M2.6) | Same shelves as signed out (`ytm-rich-section-renderer` > `grid-shelf-view-model`); Home also has single `ytm-rich-item-renderer` Shorts cards | as above |
| Signed-in You page (observed 2026-12-02, M2.6) | History row `ytm-item-section-renderer` > `lazy-list` > `ytm-horizontal-card-list-renderer` mixes ordinary and Shorts cards: `ytm-video-card-renderer.horizontal-card-list-card` > `a.video-card-image[href="/shorts/<id>"]` + `div.video-card-metadata` (title link + `ytm-bottom-sheet-renderer.video-card-menu` button outside the links) | `ytm-video-card-renderer` (added in rule version `2026.12.02-2`; before it, the menu button stayed as an empty box) |
| Signed-in History (observed 2026-12-02, M2.6) | `ytm-reel-shelf-renderer` shelves of watched Shorts, and single `ytm-compact-video-renderer` cards linking `/shorts/<id>` | `ytm-reel-shelf-renderer`, `ytm-compact-video-renderer` |
| Signed-in Playlists, Watch later, Liked videos, watch page (observed 2026-12-02, M2.6) | Watch page: `ytm-reel-shelf-renderer` as signed out. No Shorts cards on the other pages in the test account | — |
| Signed-in Home, horizontal shelf (observed 2026-12-02, M3.1) | `ytm-rich-shelf-renderer.scrollable-shelf` mixes ordinary `ytm-rich-item-renderer` items with a Shorts card linking `/shorts/<id>` | The Shorts card's `ytm-rich-item-renderer` (existing rule; 0 of 17 Shorts links visible) |
| Signed-in language | The website language follows the Google account setting, not the app locale; Japanese was observed signed out only | — |

Ordinary video cards observed: `ytm-rich-item-renderer` > `yt-lockup-view-model` (Home), `ytm-video-with-context-renderer` (search, watch), `ytm-compact-video-renderer` (channel). They link to `/watch?v=`. Some Shorts titles contain "#shorts"; ordinary videos may too, so titles are not used.

## Platform behavior relevant to enforcement (react-native-webview 14.0.1 source)
- Android `onShouldStartLoadWithRequest`: waits at most 250 ms for the JavaScript answer, then allows the load (fails open). It is not called for same-document (pushState) navigation.
- iOS `onShouldStartLoadWithRequest`: the native decision handler waits for the JavaScript answer with no timeout (fails closed).
- Same-document route changes reach the app through `onNavigationStateChange` on both platforms: Android via `doUpdateVisitedHistory` (load-start event), iOS via the library's built-in pushState/replaceState/popstate shim (load-finish event).
- Early script (`injectedJavaScriptBeforeContentLoaded`):
  - iOS: a `WKUserScript` at document start for every main-frame document.
  - Android: evaluated from `onPageStarted`. Not guaranteed to run before the page's own scripts.
  - Neither can be limited by host. The script itself must exit at once on any non-YouTube host (see STATUS.md decision).
- Observed at runtime (M2.6): Android System WebView 145 and the iPhone (iOS 26.7.3, Expo Go) both report `css=true`, so the `:has()` stylesheet is applied at document start. The iPhone's filter instance reported healthy on rule version `2026.12.02-2`.
- `onMessage`: `window.ReactNativeWebView.postMessage` is reachable by the website's own scripts (Android: all frames), so messages are untrusted hints.

## Open questions for review
1. A Short opened by its `/watch?v=` URL plays in the normal player. Blocking it would need a per-video lookup (not a route), so it is treated as an ordinary watch page. Shorts links and cards are removed, so normal navigation does not reach this form.
2. `youtu.be/<id>` shared links are not allowlisted and open the external-link prompt. They never load in the app.
