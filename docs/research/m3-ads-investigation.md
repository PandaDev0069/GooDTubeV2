# M3.1 — Ads on the mobile YouTube website and policy review (investigation)

Date: 2026-12-02. Engineer: implementation engineer (Claude Code). Outcome: no ad filter was built. The owner decided this after the review (see "Owner decision").

## Method
- Environment: Android emulator `Pixel_10_Pro_XL` (Android 17 / API 37), Android System WebView 145.0.7632.218, the app's debug development build at `deef191` (M2 code; the Shorts filter `2026.12.02-2` running, no ad rules). Pages loaded in the app's own WebView.
- Inspection: read-only Chrome DevTools protocol queries over `adb forward`, as in M2.1. The helper refuses any page outside `m.youtube.com`, `www.youtube.com` and `youtube.com`. Probes returned only:
  - custom element names and counts
  - element sizes and visibility
  - the tag chain above exact ad words ("Sponsored", "Ad", "Promoted", "広告", "スポンサー", "Paid promotion", and short texts containing them)
  - the player's ad state (`ad-showing` class, ad module, skip button, companion slot), and video position, duration and paused state

  No titles, channel names, video IDs or account data were recorded.
- Ad-like elements were searched two ways: by tag name (`ad`, `promo`, `promoted`, `sponsor`, `companion`, `banner`, `mealbar`, `merch`, `masthead`, `statement`, `brand`, `premium`, `upsell`, `offer`, `sparkles`, `display`, `enforcement` as a name part) and by ad words in text and `aria-label`. All elements in the DOM were checked, including hidden ones, so the Shorts filter could not hide an ad from the survey.
- Scrolling: real touch swipes (`adb shell input swipe`). Programmatic scrolling did not trigger the feed continuation reliably. Watch pages were opened from the first ordinary links on home or search, and playback was started by a tap on the control labelled "Play" when it was shown (otherwise the website autoplayed after an earlier gesture). Each watch page was sampled four or five times over 16–20 s.
- Languages: English (device default) and Japanese (per-app locale `ja-JP`, as in M2.1).
- Account states: signed in (owner's test account, no Premium), then signed out through the website's account switcher with the owner's permission.
- iOS: not inspected (Safari Web Inspector needs a Mac).

## Observations
| Surface | Signed in, EN | Signed out, EN | Signed out, JA |
|---|---|---|---|
| Home feed | 0 ad elements after 18 scripted scrolls, and again after 25 swipes (62 items) | 0 after 25 swipes (33 items) | 0 after 20 swipes |
| Search results | 0 on "laptop", "car insurance", "iphone 17", "vpn" (up to 135 results scrolled) | 0 on "laptop", "car insurance" | 0 on 3 searches ("ノートパソコン" twice, "料理") |
| Watch page, below the player | `ytm-companion-slot` present, empty and 0×0. No recommendations rendered in one sample | same; no ad words | same |
| Watch page, player | 1 of 3 pages: in-stream ad loaded (player classes `ad-created ad-showing ad-interrupting`, `div.video-ads.ytp-ad-module`, ad durations 15 s and 32 s), waiting for a user gesture. After the Play tap the main video played from 0 s within 3 s, and the accessibility tree held "Unable to play media.". The other 2 pages played content directly | 7 of 7 pages played content directly (no `ad-showing`, skip button, ad text or companion) | 3 of 3 pages played content directly |

Summary: 13 watch pages and 9 search loads were sampled across both account states and both languages, plus 70 home-feed swipes and 18 scripted scrolls. They showed no display ad of any kind. One in-stream ad loaded and did not play. The website markup has element names for ads (for example `ytm-companion-slot` and `ytp-ad-module`), but on this device the slots were empty.

Baseline difference: M1.2 (same emulator, signed out, earlier on 2026-12-02) saw two in-stream ads before a video and a "Sponsored" companion with "Visit site". In this survey the first search result for that public film played with no ad; that it was the same upload was not checked. Ad serving depends on time, account, region, frequency caps and advertiser demand, so a small sample showing no ads does not mean ads never appear.

Side observation (Shorts, M2 scope): the signed-in home feed now also has a `ytm-rich-shelf-renderer.scrollable-shelf` that mixes ordinary items with a Shorts link. The existing rules hide the Shorts card (`ytm-rich-item-renderer` container): 0 of 17 Shorts links were visible. No rule change was needed.

## Ad types (M3.5 classification)
"Filter" states what GooDTube does. Nothing is filtered, because the owner decided against an ad filter (see below).

| Ad type | Observed | Filter | Technical feasibility (if requested later) |
|---|---|---|---|
| Sponsored feed cards | Not observed | Unsupported (not built) | Cosmetic hiding would fit the existing page script. No selector can be verified without a live sample. |
| Sponsored search results | Not observed | Unsupported (not built) | As above. |
| Companion ads (watch page) | Slot element present but empty; content seen only in M1.2 | Unsupported (not built) | Hiding the slot is cosmetic. The in-stream ad itself would keep playing visibly. |
| Promotional banners and overlays | Not observed (no Premium upsell, mealbar or masthead elements) | Unsupported (not built) | A modal overlay could leave a backdrop or a scroll lock if hidden. Only inline banners would be candidates. |
| In-stream ads | 1 of 13 watch pages (signed in); it did not play | Unsupported by design | Skipping, muting, hiding the player or blocking ad requests would circumvent service controls and is excluded by CLAUDE.md and the M3 authorization. |
| Creator-integrated sponsorships | Not measured (part of the video) | Unsupported by design | Detection would need a third-party segment database, which means a network request outside the app's scope. The "paid promotion" disclosure is the website's own notice and would not be hidden. |

Anti-ad-block enforcement: no warning or playback restriction was seen. GooDTube changes no ad behavior, so the restriction YouTube describes for ad blockers should not apply. Recovery, if it ever appears: reload; GooDTube has no ad setting to turn off.

## Terms and store policies (read 2026-12-02)
- YouTube Terms of Service (`https://www.youtube.com/t/terms?gl=US&hl=en`, "Effective as of December 15, 2023"), Permissions and Restrictions: users may not "circumvent, disable, fraudulently engage with, or otherwise interfere with any part of the Service (or attempt to do any of these things), including security-related features or features that (a) prevent or restrict the copying or other use of Content or (b) limit the use of the Service or Content", nor "access the Service using any automated means (such as robots, botnets or scrapers)" except as permitted.
- YouTube Help, "Allow ads on videos that you watch" (`https://support.google.com/youtube/answer/14129599`):
  - "When you block YouTube ads, you violate YouTube's Terms of Service."
  - "If you use ad blockers, we'll ask you to allow ads on YouTube or sign up for YouTube Premium."
  - "If you continue to use ad blockers, we may block your video playback."
- Google Play, Device and Network Abuse (`https://support.google.com/googleplay/android-developer/answer/9888379`) lists among its violations "Apps that block or interfere with another app displaying ads" and "Apps that access or use a service or API in a manner that violates its terms of service".
- Google Play, Spam policy (`https://support.google.com/googleplay/android-developer/answer/9899034`): not allowed are apps whose primary purpose is to "provide a webview of a website without permission from the website owner or administrator" (search-result summary; the page itself was not read).
- Apple App Review Guidelines (`https://developer.apple.com/app-store/review/guidelines/`). The fetch was truncated, so this wording comes from a summary of the page and must be checked against the live page before any submission.
  - 4.2: apps should go "beyond a repackaged website".
  - 5.2.2: an app that displays content from a third-party service must be "specifically permitted to do so under the service's terms of use".
  - 5.2.3: no downloading of media from third-party sources such as YouTube without authorization.

Assessment (not a legal determination): YouTube's own help text treats blocking its ads, including cosmetic hiding, as a Terms violation, so no ad-hiding rule is "compliant" in YouTube's view. Both stores tie acceptance to the third-party service's terms. The WebView and minimum-functionality rules are distribution risks for the whole app, not only for ad filtering (see the risk register).

## Owner decision (2026-12-02)
The policy finding and the survey were put to the owner before any ad-filter implementation. The owner decided:
- GooDTube is for development and single-user use. Nothing will be published, so the policy findings above weigh less for this project.
- The current build shows no ads, so it stays as it is: no ad filter, and no toggle, which is not needed while no ads appear.

This changes the M3 authorization (ad filtering with an ON/OFF toggle) for the system engineer's review (ADR-020).

## Design notes, if ad filtering is requested later (not implemented)
- Add an `ads/` rule set beside `shorts/`, with its own version, its own stylesheet element and its own health fields. Run it inside the existing page script and MutationObserver (no second observer), with every ad step in its own `try`/`catch`, so an ad-rule failure cannot reach Shorts processing.
- Turn it on and off by message from the app. Turning it off removes the ad stylesheet and unmarks ad containers, with no reload, so the session is unaffected. Store the preference locally (the M4 `app_settings.approved_content_filter_enabled` column).
- Pause media inside any hidden ad container, so no invisible ad keeps playing. Never touch the player, `ad-showing` state, skip controls, disclosures or modal overlays.
- Selectors must come from live samples. None could be collected in this survey.
