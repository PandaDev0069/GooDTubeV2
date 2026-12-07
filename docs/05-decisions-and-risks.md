# Architecture decisions and risk register

## Baseline decisions (proposed by system engineer)
- ADR-001: Expo + React Native + TypeScript, Windows-first. Reason: shared native shell and rapid preview; cloud iOS build removes local Xcode requirement. Tradeoff: custom platform filtering may require development build/config plugin. No local iOS simulator on Windows.
- ADR-002: official website via WebView, no API/OAuth integration or custom server. Reason: preserve site functionality and reduce infrastructure. Tradeoff: website changes and login restrictions outside our control.
- ADR-003: local SQLite canonical storage, small UI state store. Reason: atomic daily counters and recurring schedules; no sync. Tradeoff: local reset/clock changes can evade controls.
- ADR-004: layered Shorts filtering (navigation + DOM), always on with no user toggle (confirmed 2026-12-02); fail closed for known route/filter failures. Reason: native route guard survives some DOM changes. Tradeoff: unknown Shorts cannot always be classified; overblocking ordinary videos is unacceptable.
- ADR-005: local, approved, separable content filtering; no service-control circumvention. Reason: reliability, security and compliance. Tradeoff: requested full ad blocking may be unavailable.
- ADR-006: foreground browser access time, not actual video play duration. Reason: captures distraction including browsing, simple platform-neutral accounting. No background playback in MVP. Owner can revise later.
- ADR-007: editable schedules/limits with no PIN; recurring weekday windows; local calendar day. Reason: self-control product, not parental security. Tradeoff: users can change limits themselves.
- ADR-008: staged implementation with explicit cross-platform gates and Git commits. No claim of an app-store-ready app until separate compliance review.

## Decisions from the M1 review (system engineer, 2026-12-02)
- ADR-009: keep the react-native-webview architecture; website sign-in in the WebView works on Android (dev build) and iPhone (Expo Go, preliminary).
- ADR-010: URL parsing uses a strict, fail-closed canonical HTTPS parser instead of a WHATWG polyfill (provisional). Differential tests against WHATWG `URL` stay as regression tests. Revisit if the WebView reports non-canonical URLs that must be allowed.
- ADR-011: Y04 "clear site data" moves to M4 together with W06; no cookie-management dependency until then.
- ADR-012: background playback enforcement (pause or unmount on background) is M5 scope; until then, pausing depends on website behavior (Premium accounts may keep playing).
- ADR-013: Expo Go remains the preliminary iOS verification path; native-build iOS behavior stays unverified until a paid Apple Developer membership is approved.

## Decisions from the M2 review (system engineer, 2026-12-02)
- ADR-014: the filter script runs at document start in every top-level document, because the platforms cannot limit it by host. It exits at its first statements unless the document is a top-level HTTPS document on an approved YouTube host. On sign-in and other pages it makes no DOM change, registers no event and collects no data. Accepted.
- ADR-015: a regular `/watch?v=<id>` URL is an ordinary watch page even when the video is a Short. Blocking it would need a per-video lookup. Accepted as a documented MVP limitation; Shorts links and cards are removed, so normal navigation does not reach this form.
- ADR-016: the Android popup WebView leak (react-native-webview keeps a temporary WebView after a vetoed `onCreateWindow`) is investigated in M6, or earlier if it causes security or stability problems.
- ADR-017: signed-in Japanese testing and direct Shorts URL testing on iOS move to M6. Expo Go runtime evidence on iOS is accepted as preliminary (see ADR-013).
- ADR-018: Shorts filtering stays permanently enabled, with no user toggle (confirms ADR-004). It runs in every ad-filter mode.

## Decisions from the M3 authorization (system engineer and owner, 2026-12-02)
- ADR-019: ad filtering is optional and user-controlled, with an ON/OFF toggle in a minimal settings interface (moved into the full settings screen in M4). The preference is stored locally and applied immediately where possible; turning it off restores normal website behavior; switching never resets the sign-in session. Ad rules are separate from Shorts rules and versioned independently. An ad-filter failure must never disable Shorts protection.
- ADR-020 (owner, 2026-12-02, after the M3.1 review; supersedes the implementation part of ADR-019; **accepted by the system engineer 2026-12-02**): no ad filter and no ad-filter toggle are built.
  - The M3.1 survey found no display ads on the tested surfaces, and one in-stream ad that did not play (`docs/research/m3-ads-investigation.md`).
  - YouTube's help text says blocking its ads violates its Terms.
  - The owner states that GooDTube is for development and single-user use with no publishing, and keeps the website as it is.
  - If ads appear later, ad filtering is a new owner request; the design notes in the M3.1 document apply.

## Decisions from the M3 review (system engineer, 2026-12-02)
- ADR-021: M3 is approved as a completed feasibility investigation. Y07 is recorded as "not implemented by owner decision following the policy investigation". The `approved_content_filter_enabled` column is removed from the planned database schema. The investigation document is kept for future development. Shorts filtering remains permanently enabled (ADR-018).

## Proposals from M4 (implementation, 2026-12-03; awaiting system engineer review)
- ADR-022: schema version 1 differs from the proposed schema. There is no `theme` column (the app follows the system theme; a later migration can add it), and no `approved_content_filter_enabled` column (ADR-021). Blocked periods use database-assigned integer IDs instead of text IDs. `usage_sessions` was added so that a retried checkpoint is never counted twice. Tables are `STRICT` with `CHECK` constraints; migrations use `PRAGMA user_version`; a database from a newer app version is refused, not repaired.
- ADR-023: daylight-saving semantics. Each occurrence of a blocked period becomes a real-time interval from the first instant the clock shows its start to the first instant it shows its end. A start inside a skipped hour begins at the transition. On the long day the repeated hour is not blocked a second time. A period lying entirely inside a skipped hour does not occur that day. Usage is real elapsed time split at local midnights.
- ADR-024: Y04 website data reset uses a local Expo module (`modules/site-data`, Android only) that calls AndroidX `WebStorageCompat.deleteBrowsingData`, offered only where `WebViewFeature.DELETE_BROWSING_DATA` is supported. The older platform calls left Cache Storage behind when measured, so there is no fallback to them. iOS and Expo Go show that clearing is unavailable and how to sign out on the website; the iOS implementation (`WKWebsiteDataStore`) waits for a native iOS build (ADR-013). No cookie values are read.
- ADR-025: WebView lifecycle. Watch stays mounted behind the Usage and Settings tabs and the blocked time editor. Leaving Watch pauses page media with a fixed script on approved hosts (courtesy only). The back handler is active only while Watch is focused. In M5, blocking replaces `BrowserScreen` with a native blocked screen, which unmounts the WebView; the page script is never part of enforcement.
- ADR-026: tests run repositories against Node's built-in `node:sqlite` (a real SQLite engine) instead of mocking expo-sqlite, and the time zone and DST cases against IANA zones through `Intl`. Device behavior of expo-sqlite is covered by the Android and iPhone checks.
- ADR-027: blocked times are edited with hour and 5-minute stepper buttons instead of a native time picker, which avoids a new native dependency and works the same in Expo Go. A picker can replace it later without changing the domain. *Superseded by ADR-050 (M7.4).*

## Decisions from the M4 review (system engineer, 2026-12-03)
ADR-022 to ADR-027 provisionally accepted on their summaries. The Android website-data module is kept; clearing stays explicitly unavailable on iOS and in Expo Go. A signed-in Android session must be cleared once before M6 acceptance. The owner's iPhone checks for M4 remain pending.

## Proposals from M5 (implementation, 2026-12-03; provisionally accepted 2026-12-03)
- ADR-028: usage tracker (`src/features/wellbeing/tracking/usageTracker.ts`).
  - Elapsed time comes from the monotonic clock (`performance.now()`), so delayed, skipped or suspended timers and wall-clock changes neither add nor remove time. Each measured span is assigned to local dates by the wall clock at the end of the span and split at local midnight.
  - Operations are serialized, and each one is timed when it is called. A stop that waits behind a write therefore adds nothing.
  - Usage is saved as numbered checkpoints, every 5 seconds while counting and on every stop. A failed checkpoint is resent unchanged before anything new, so a write whose reply was lost is ignored as a duplicate. A session row is opened at the first checkpoint of a counting interval and closed when counting stops.
  - A gap of more than 30 s between two measurements of a running interval is not counted: the JavaScript thread did not run, so nothing is known about that period.
  - Clearing usage goes through the tracker and discards time measured before the clear.
- ADR-029: access coordinator (`src/features/wellbeing/policy/accessCoordinator.ts`).
  - It is the single authority on access: settings, saved plus unsaved usage, wall clock, calendar, app lifecycle, Watch focus, browser presence and storage readiness.
  - Evaluations are serialized. They run on startup, lifecycle changes, navigation, settings changes, usage clearing, at the next deadline (limit runs out, blocked period starts or ends, midnight) and every 5 s while the app is not in the background.
  - The 5-second evaluation detects wall-clock and UTC-offset changes. Re-evaluation after such a change therefore takes up to 5 s; Android has no broadcast for it without more native code.
  - Fails closed: nothing is allowed before the first evaluation. A storage error, or usage that cannot be saved, blocks Watch until a retry succeeds. Unsaved time stays in memory.
  - Time counts only while the app is `active`. iOS `inactive` (app switcher, Control Center) does not count.
  - After a return from the background the last decision is not trusted (`revalidating`): the browser stays suspended until an evaluation that began after the return has finished. Found on the device: without this, a new WebView was created for about 0.4 s on the stale "allowed" decision before a block that had started in the background was applied.
- ADR-030: enforcement and background playback.
  - Whenever access is not granted, the Watch route renders the native blocked screen instead of the browser, which unmounts the WebView. The page script plays no part.
  - In the background the browser is suspended: its WebView is unmounted, and on return a new WebView opens the last allowed YouTube page. That URL is kept in memory only and is never a Shorts route or a sign-in page.
  - On Android, React Native's renderer applies view removals only while the activity is resumed (`FabricUIManager.onHostPause` pauses its frame callback), so the unmount alone first takes effect when the app returns. A local module (`modules/webview-guard`) therefore loads `about:blank` in every WebView of the activity in the native pause callback, which unloads the page and its media at once. Cookies and storage are untouched.
  - iOS relies on the system suspending the app, which has no background audio mode. Unverified until a native iOS build exists (ADR-013).
- ADR-031: when a restriction ends, Watch returns on its own with a new WebView at the home page. There is no override, snooze or "continue" action. Settings and Usage remain available while Watch is blocked. Unknown app links (for example `goodtube:///watch`) redirect to the Watch tab through `src/app/+not-found.tsx`, so they pass the same gate; a link path is never loaded in the WebView.

## Decisions from the M5 review (system engineer, 2026-12-03)
ADR-028 to ADR-031 provisionally accepted. The Android `webview-guard` module, the 5-second checkpoints with clock-change detection, and reopening the last allowed page after the background are kept. Ad filtering stays out of scope. The signed-in Android website-data reset verification is accepted. No Apple Developer membership without owner approval. M5 is conditionally approved on Android evidence; the iPhone checks remain pending by owner decision.

## Proposals from M6 (implementation, 2026-12-03; accepted by the system engineer 2026-12-03)
Each item fixes a defect found in M6 or records a choice the fix needed. Evidence is in `docs/research/m6-audit.md` and `docs/research/m6-regression.md`; commits are listed in `CHANGELOG.md`.
- ADR-032: Android loads links that open a new window (`target=_blank`, `window.open`) in the main WebView (`setSupportMultipleWindows={false}`), through the same URL policy. This closes the popup WebView leak deferred by ADR-016; iOS keeps `onOpenWindow` with the policy (`e84964a`).
- ADR-033: every top-level page the WebView reports is checked against the URL policy again, because react-native-webview 14.0.1 allows a load when the JavaScript decision takes longer than 250 ms on Android. A page the policy would not load is stopped and left: Back, or Home without history (`5d7a696`). No library patch.
- ADR-034: bounded storage and evaluation.
  - Opening the database has a 10 s limit, with an error screen and Try again. Retries share one open connection attempt (`31fafcc`).
  - An evaluation that does not finish within 10 s withdraws access (storage error "did not respond in time"), and its late result is discarded (`0610899`).
  - A limit timer that fires more than 2 s late (a JavaScript stall) gives the evaluation one more period instead of failing; a real hang is still withdrawn (`04dad18`).
- ADR-035: one well-being engine per app process.
  - An Android activity relaunch (language, font size or display size) mounts a second React root. The new engine retires the old one: it stops it, saves its usage and closes its database connection (`8c0ed74`).
  - Connections wait up to 3 s for each other's writes (`busy_timeout`).
  - A development Fast Refresh keeps the running engine (`f938136`).
- ADR-036: after a return from the background, the reopened page holds its media until the user touches the page, so a video never starts on its own (`bc18956`). This amends ADR-030.
- ADR-037: a Google sign-in page is kept, not unloaded, when the app goes to the background, and no script is sent to it (`90899f6`). The guard keeps only pages on the sign-in hosts; YouTube pages are unloaded as before. This amends ADR-030.
- ADR-038: the device calendar reads the time zone from `Intl` at every evaluation and takes UTC offsets from an `Intl` formatter for that zone (cached per quarter hour). Hermes keeps the zone of `Date` from the moment the engine starts, so a time-zone change was ignored until a restart (`16d0793`). Replaces the `getTimezoneOffset` calendar of M4.
- ADR-039: while a native view covers the WebView (error view, Shorts notice, degraded state, loading), the WebView and the library's own error page are hidden from accessibility services (`da99899`).
- ADR-040: the bottom navigation is the one surface where Shorts rules use classes (`.pivot-bar-item-tab.pivot-shorts`, `.pivot-bar-item-tab.shorts`), because the website renders that tab without its own element or link. The second class covers the website's built-in fallback tab, shown when its tab data does not load (rule set `2026.12.03-1`, `befb5f8`).
- ADR-041: layout rules from the M6.5 review.
  - Native screens stay clear of the side safe-area insets, and of the bottom inset wherever no tab bar is shown (landscape, the schedule editor) (`5525e42`).
  - Every touch target is at least 48 dp (`6d7b601`).
  - Switches are named by what they control (`a1a0fe2`).
- ADR-042 (accepted by the system engineer 2026-12-03): keep the 30 s gap rule of ADR-028 for the MVP. A JavaScript stall over 30 s is not counted; one up to 30 s at the moment the app leaves the foreground can be counted (measured worst case about 15 s). Alternatives are a 15 s threshold or a post-MVP native foreground signal (`docs/research/m6-audit.md`).
- ADR-043 (accepted by the system engineer 2026-12-03): accept for the MVP that the Android app-switcher overview does not pause the app. A native window-focus signal would be a post-MVP item.
- ADR-044 (owner, 2026-12-03): the standalone Android build keeps the placeholder identifier `com.placeholder.goodtube` and the template debug signing key for now. It is a test build for the owner's own devices. The final identifier and the signing method are decided before final signing. The keystore and its passwords never enter the repository. Nothing is published.

## Decisions from the M6 review (system engineer, 2026-12-03)
M6 is approved with the documented acceptance limitations (`docs/MVP-ACCEPTANCE.md`).
- ADR-032 to ADR-041 are accepted on the documented evidence.
- ADR-042: the 30 s gap threshold is kept.
- ADR-043: the Android app-switcher limitation is accepted for the MVP.
- ADR-044: the temporary test signing and the placeholder identifier stay until the owner decides otherwise.
- Advertisement filtering stays out of scope (ADR-020, ADR-021).
- All pending Android and iOS acceptance tests stay open: the signed-in Android re-run and `docs/IOS-TEST-CHECKLIST.md`.

## M7 design constraints (system engineer, 2026-12-03)
M7 is native UI and UX refinement. M7.0 is an audit only, with no application UI change; implementation waits until the system engineer and the owner have finalized the design.
- The YouTube website is not redesigned.
- Shorts filtering is preserved.
- Usage tracking, enforcement, authentication and database behavior do not change.
- Icons are introduced only where they improve clarity, without visual clutter.
- Accessible labels and 48 dp minimum touch targets are kept.
- Reusable native components are preferred over large UI frameworks.
- No new UI dependency is installed before approval.

## M7.1 and M7.2 decisions (system engineer authorization, 2026-12-03)
M7.0 approved. The authorization supersedes all earlier navigation proposals and approves `@expo/vector-icons` with the font packages it needs, subject to SDK compatibility. Usage, Settings, the schedule editor, the blocked screens and branding are not redesigned yet.
- ADR-045 (M7.1): one design system in `src/shared/theme/`. `tokens.ts` holds the spacing, radius, size and type scales and the pressed and disabled opacities; `colors.ts` holds the light and dark palettes (blue accent kept, plus separator and switch-off colors); `navigationTheme.ts` derives the React Navigation theme from the palette. System fonts only. Shared components in `src/shared/components/` (`Section`, `ActionButton`, `FilledButton`, `StatusNote`, `Metric`, `AppSwitch`, `Icon`) replace per-screen copies, and every switch is an `AppSwitch` (accent when on, neutral gray when off).
- ADR-046 (M7.1): icons come from `@expo/vector-icons` 15.1.1 (Ionicons, outline style only), with `expo-font` 58.0.12 and `expo-asset` 58.0.21, all installed with `npx expo install` and registered as config plugins. The font is loaded at runtime from the bundled asset, as in Expo Go; no font is embedded natively. `Icon` accepts a closed list of names (today the three tab icons) and is hidden from accessibility, since the control around it carries the label.
- ADR-047 (M7.2): the native browser toolbar (Back, Home, Reload) is removed and not merged into another bar. Back is Android hardware back and the iOS edge swipe; home is the website's own logo and navigation. The internal recovery paths are kept: the error view's "Try again" and "Go to home page", the Shorts covers' buttons, the security and Shorts route checks, and the remount after website data is cleared. Without Reload, a page that loads but looks wrong is recovered by navigating on the website or by backgrounding and reopening the app.
- ADR-048 (M7.2): the bottom navigation is the only native navigation: Watch (`play-circle-outline`), Usage (`bar-chart-outline`) and Settings (`settings-outline`), icon over label, equal widths. The height is 58 dp at the default font size plus the bottom inset, and grows with the font scale (`tabBarHeight`) so labels are never clipped. The bar has a hairline top separator and no shadow; active items take the accent, inactive items the secondary text color. It is hidden only over the browser on Watch in landscape; it stays on Usage, Settings and the blocked screen in both orientations. Website full screen covers it.
- ADR-049 (M7.2): the native areas around the WebView (the status-bar strip and the landscape side bands) and the WebView's own background take the website's background for the page shown: `#0F0F0F` on the website's watch page and in dark mode, `#FFFFFF` otherwise. The status-bar icons are light over the dark color. The tone comes from the URL the WebView reports (`pageTone.ts`); nothing in the page is read or changed. The website's own variations stay (see `docs/KNOWN-LIMITATIONS.md`).

## M7.4 decision (owner authorization, 2026-12-03)
- ADR-050 (M7.4, replaces ADR-027's steppers): the Start and End fields of the blocked-time editor are full-width rows showing HH:mm. Tapping one opens a shared React Native `Modal` titled "Start time" or "End time" with two snapping `ScrollView` wheels, Hour 00–23 and Minute 00–59 (zero-padded, fixed ends, no wrap-around, independent columns, 24-hour regardless of the device's 12/24-hour setting), a centred selection band, Cancel and Done. No new dependency.
  - Each opening has its own temporary selection, seeded from the editor's current draft. Done sets hour × 60 + minute on that one field of the draft; Cancel, Android Back and the iOS escape gesture discard it. Storage is written only by the existing Add and Save; the schema, coordinator and schedule evaluation are unchanged.
  - Rows are a whole number of dp (`max(48, ceil(28 × font scale) + 16)`), used for both layout and `snapToInterval`. The dialog shows 5, 3 or 1 rows, whichever fits inside the safe area with the title, labels and buttons; if even one does not fit, the card scrolls so Cancel and Done stay reachable.
  - A wheel is settled when it is not touched or dragged, not in momentum, and rests on a row: at momentum end, or 120 ms after the last event when there is no momentum. Done waits for both wheels to settle and then uses their final values, so a quick tap cannot commit a stale value. During momentum only a 1 s fallback applies (Android showed that a shorter quiet timer let a busy JavaScript thread interrupt a fling).
  - Accessibility: each column is one adjustable control ("Hour", value "22") with increment and decrement actions; its rows are hidden. Focus moves to the dialog title on open and back to the row on close; Android uses a hover-enter event for this, because TalkBack ignores React Native's `focus` event on views without keyboard focus.
  - Owner approval (2026-12-06): approved for Android only. iOS stays unapproved until the iPhone check I-26 has been run.
  - Review corrections (2026-12-06):
    - The card's scroll view is always rendered and is enabled only when the card does not fit. Before, the wrapper appeared only in the short layout, and adding it remounted the wheels at their opening values.
    - Interrupted Android drag (second correction, after `7a7d977`). React Native's Android touch dispatcher stops forwarding a gesture to JavaScript once a scroll view takes it over. The scroll view reports the end of a drag only on `ACTION_UP`. A native cancellation therefore ends a drag without any event. On Android, a new JavaScript touch start is always a new gesture, so pressing Done clears a drag or touch still marked on either wheel. The wheel then settles from its last offset, and a fling still waits for its momentum end. A new touch on a wheel clears its own stale drag. The handling of the JavaScript touch cancellation is unchanged from `58e0485`. iOS always reports the end of a drag and is unchanged.
- ADR-051 (iPhone findings, 2026-12-06):
  - On iOS, `AppSwitch` sets only the accent on-track. It passes no off-track color, `ios_backgroundColor` or thumb color. React Native paints `ios_backgroundColor` as a rounded rectangle behind the switch, and on iOS 26 that showed as a grey block below each switch. Android keeps the ADR-045 colors.
  - The editor's back button is titled "Settings" instead of the route group name "(tabs)".
  - The editor's scroll view uses `contentInsetAdjustmentBehavior="automatic"`. On iOS 26, react-native-screens lays the screen out under the native header, and the owner's iPhone (Expo Go) showed the days row under the header. UIKit insets only by the part of the header that actually covers the view, so the content is never inset twice. All three changes still need the owner's iPhone check.

## Owner request: Open App button on iPhone (2026-12-06)
- ADR-052: on iOS only, the website's "Open App" button in the top bar of regular watch pages is hidden. It sits between the logo and Search, and its link uses the `vnd.youtube:` app scheme, which the app's navigation policy never opens, so inside GooDTube it does nothing. The owner asked for its removal; the system engineer's handoff limited it to this control, on watch pages, on iOS.
  - Identified on the owner's iPhone (iOS 18.7, Expo Go, signed in, English). The diagnostic is excluded from the commit. Structure: `ytm-mobile-topbar-renderer` › `.mobile-topbar-header-content` › `ytm-button-renderer` › `a[href^="vnd.youtube:"]`. The website inserts the button a few seconds after the page arrives. The observed signed-in watch page showed Open App, Search and More options.
  - Mechanism: one more rule in the document-start stylesheet of the existing page script (`src/features/filtering/cosmetic/openAppButton.ts`): `html[data-goodtube-watch] ytm-mobile-topbar-renderer .mobile-topbar-header-content > ytm-button-renderer:has(> a[href^="vnd.youtube:"]) { display: none !important; }`. The page script sets `data-goodtube-watch` on `<html>` while the path is `/watch`, with the same route checks as the Shorts guard (load, `pushState`, `replaceState`, `popstate`), so the rule follows navigation between videos and is released on other pages. The selector uses no text, so it does not depend on the language.
  - The rule changes only CSS visibility. The observed logo, Search, More options and menu items with the same app link do not match. The existing YouTube host check still excludes Google sign-in. Android uses the shared script with the Open App rule disabled. The script bytes changed and before-and-after fixture checks found matching behavior. The Shorts rule version is unchanged.
  - Not used: the "Control Panel for YouTube" extension's rule `html.watch-scroll .mobile-topbar-header-sign-in-button`. It targets the signed-out sign-in slot, which did not match the observed markup and could hide sign-in.
  - The selector depends on the observed markup. Recheck with I-28 if the control reappears. The system engineer approved the committed change for the owner-verified I-28 scope. Signed-out iPhone, live Japanese website and native iOS checks remain pending.
  - Owner decision (2026-12-06, after the review): hide the button on Android too. This supersedes the iOS-only scope above. The emulator (Android 17, WebView 145, Expo Go, signed out, English) shows the same structure, but the link uses `intent://m.youtube.com/watch…`. The rule now has two selectors, one per platform's link: `vnd.youtube:` on iOS, and on Android only the observed YouTube watch link prefix `intent://m.youtube.com/watch` (review correction: a plain `intent:` match also hid buttons for other apps in the same place). The diagnostic recorded only the scheme, host and first path segment of the link, so the intent's package and fragment are not used. Both platforms run one script, with the watch marker always on, so the platform option and `watch: null` are removed. Verified on the emulator: the button is hidden on a watch page, after opening a suggested video and after Back. Playback, the logo, Search and ⋮ work, and Home shows no Shorts. On Android, the button previously did nothing when tapped (M6 B02).

## Owner request: app icon and private builds (2026-12-06)
- ADR-053 (owner): the launcher icon is the owner-supplied GooDTube artwork, wordmark included. This authorizes the icon only; the splash screen and in-app design are unchanged.
  - `assets/images/icon.png` is an opaque 1024 × 1024 Lanczos resample of the 1254 × 1254 source, used for the standard and iOS icons; iOS applies its own corner mask.
  - `assets/images/android-icon-foreground.png` is 1024 × 1024 with a transparent background. Background pixels that touch the image edge, and the letter counters below the emblem, were unmixed from the source background `#FDF9FA`. The art is scaled to 0.4416, so the farthest content pixel is 31.8 dp from the centre, inside the 33 dp safe-circle radius. The adaptive background is the colour `#FDF9FA`.
  - The template background image and monochrome layer are no longer referenced. Themed-icon launchers therefore show the full-colour icon. The two template files stay in `assets/images/` unused.
  - The wordmark is legible at 2× and 3× launcher densities and on the emulator's circular mask. It is kept.
- ADR-054 (owner): the iPhone test build is an unsigned Release IPA built by GitHub Actions (`.github/workflows/ios-unsigned-ipa.yml`, see README). The owner signs and sideloads it. No EAS, paid Apple membership, device registration, App Store or TestFlight. The owner chose to push the source to the existing **public** repository `PandaDev0069/GooDTubeV2`, on the branch `build/ios-unsigned-ipa` only; `master` on GitHub is unchanged. Identifier and signing stay as in ADR-044 until the owner decides otherwise.
- ADR-055 (owner, 2026-12-07): publish the MVP as release **v1.0.0** on GitHub, under the MIT license (`LICENSE`).
  - **Assets.** The existing binaries from `a16bb47`, renamed: the test-signed APK as `GooDTube-1.0.0-android.apk` and the unsigned IPA as `GooDTube-1.0.0-ios-unsigned.ipa`, with `SHA256SUMS.txt`. No new IPA was built, at the owner's request.
  - **Version.** Inside the apps the version reads 0.1.0 (build 1); the next build should raise `version` in `app.config.ts`.
  - **Policy change.** This replaces the earlier "no publishing" position (2026-12-02) for GitHub. App stores stay out of scope.
  - **Accepted by the owner.** The APK carries the public debug key and the placeholder identifier (ADR-044). The README tells users what that means for updates, and points them to the YouTube terms and the non-affiliation notice.
  - **Amended 2026-12-07, after the system engineer's release review (P1).**
    - The owner withdrew the APK from v1.0.0, and the IPA stays. `SHA256SUMS.txt` now lists only the IPA.
    - The README and the release notes no longer say that all data stays on the device, because Android may back it up.
    - Android returns in a later release, once the owner has approved a permanent identifier and a private key. A new identifier would install alongside the withdrawn test build, with separate data.
- ADR-056 (owner, 2026-12-07; signing approach approved by the system engineer): the permanent app identifier is `io.github.pandadev0069.goodtube` for Android and iOS. It replaces `com.placeholder.goodtube` and ADR-044.
  - **Version.** The next release is v1.0.1, with embedded version 1.0.1 and build 2 (`versionCode` 2, `buildNumber` "2"), so the embedded version matches the tag.
  - **Signing.** Release builds are signed with an owner-controlled private upload key. The plugin `plugins/withReleaseSigning.js` reads it from four `GOODTUBE_UPLOAD_*` Gradle properties outside the repository. A release build without them fails, so it cannot fall back to the public debug key. The owner creates and backs up the keystore; the implementation never handles the passwords. The finished APK is checked against the public certificate fingerprint.
  - **Auto Backup.** The owner decided to restore Android with signing and version only. The P1 Auto Backup finding is not fixed in 1.0.1 and must be stated in its release notes. The system engineer had recommended fixing it first, so this is recorded as an owner decision against that recommendation.
  - **Coexistence.** The new identifier installs beside the withdrawn test build. Settings, usage history and the website sign-in start fresh.
  - **Release (owner, 2026-12-07).** v1.0.1 is published with the owner-signed APK only. The owner confirmed the certificate fingerprint. There is no new IPA, because the app itself did not change; the v1.0.0 IPA stays the iPhone download, with version 0.1.0 and the placeholder identifier inside. The next IPA build will carry the new identifier.

## Risks
| Risk | Severity | Mitigation / fallback |
|---|---|---|
| Google embedded sign-in rejection | Critical | M1 real-device spike. Google disallows OAuth in embedded user agents. Website sign-in is not guaranteed; system browser session may be separate. Do not spoof, copy cookies, or assume OAuth solves WebView session. If blocked, choose guest-only revised scope, external browser mode with reduced app control, or redesign only with owner approval. |
| YouTube site changes | High | Versioned local rules, fixtures, SPA tests, filter status and maintenance workflow. No promise of zero Shorts forever. |
| Ad removal unsupported or conflicting with terms | High | M3.1 (2026-12-02): YouTube help says blocking its ads violates its Terms; Google Play and Apple tie apps to the service's terms. Owner decision ADR-020: no ad filter. The website is shown unchanged apart from Shorts filtering. |
| Distribution of a WebView app of a third-party website | High | Google Play's spam policy forbids a webview of a website without the owner's permission; Apple 4.2 and 5.2.2 apply. Owner: no publishing (2026-12-02); since ADR-055 (2026-12-07), GitHub releases only, no app store. The README carries a non-affiliation notice and points to YouTube's terms. Revisit before any store distribution. |
| Public release signed with a public key | High | The v1.0.0 APK used the public debug key (ADR-044, ADR-055), so a third party could sign an APK that installs as an update over it. The APK was withdrawn on 2026-12-07. The README tells users to take updates only from this repository's releases. A build signed with a private key under a new identifier can install beside the test build and starts with separate app data. Since ADR-056 (v1.0.1), release builds require the owner's upload key and cannot be signed with the debug key; losing that key would block all updates. |
| Apple/Google store review | High | Private development first. Verify minimum functionality, third-party content/service terms, privacy disclosure and current Play rules before distribution. Native wellbeing adds independent functionality but does not guarantee approval. |
| No iOS device/signing | High | Unsigned Release IPA from GitHub Actions (ADR-054), signed and sideloaded by the owner on a physical iPhone. A free-account signature expires, and some signing tools rewrite the bundle identifier. Record untested status until the IPA runs on the device. |
| Source pushed to a public repository | Medium | The owner chose the public repository for the iOS build (ADR-054). Never commit secrets, cookies, keystores or provisioning files (`.gitignore`, review `git diff` before each push). Push only approved commits to the build branch. |
| Media/fullscreen platform divergence | High | Real devices, separate adapter only where needed, no background audio/PiP bypass. |
| Time tracking loss on process death | Medium | Periodic atomic checkpoints; document bounded normal-case loss and local clock tampering. |
| Incomplete website data reset | Medium | M4: only `deleteBrowsingData` is used, after a feature check; the older calls left Cache Storage behind. Verified with sentinel cookie, localStorage, IndexedDB and Cache Storage entries on the emulator. Unavailable platforms say so instead of clearing partially. |
| WebView security/credential exposure | High | Official HTTPS, strict origin policy, no credential capture/copy, no auth injection or sensitive logs. |
| SPA route races | High | Native guard plus bounded DOM/SPA monitoring, block known route and recover last allowed; test visible flash and regressions. |
| Android navigation decision timeout | High | react-native-webview 14.0.1 allows a top-level load when the JS decision takes over 250 ms. Shorts enforcement detects and recovers after navigation (M2), and every reported top-level page is checked again and left if denied (ADR-033). Such a page can render for under a second. |
| Standalone build signed with a public key | Medium | The test APK uses the template debug key (ADR-044), so anyone could sign an APK that installs over it. Install only from your own build; switch to the owner's keystore before relying on the app long-term. |

## Official references (reviewed 2026-12-02 for planning; verify again at implementation)
- Expo environment: https://docs.expo.dev/get-started/set-up-your-environment/
- Expo WebView: https://docs.expo.dev/versions/latest/sdk/webview/
- WebView guide/reference: https://github.com/react-native-webview/react-native-webview/blob/master/docs/Guide.md and https://github.com/react-native-webview/react-native-webview/blob/master/docs/Reference.md
- iOS cloud device builds: https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/
- Expo development builds: https://docs.expo.dev/develop/development-builds/introduction/
- SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
- Testing: https://docs.expo.dev/develop/unit-testing/
- Google OAuth policies: https://developers.google.com/identity/protocols/oauth2/policies
- Google auth best practices: https://developers.google.com/identity/protocols/oauth2/resources/best-practices
- YouTube service terms (Japan region): https://www.youtube.jp/t/terms
- Apple review guidelines: https://developer.apple.com/app-store/review/guidelines/

These references establish constraints, not that this design has been tested or approved for distribution. YouTube API developer policies are not the architecture basis because no API is planned; general service terms still matter. Confirm applicable regional terms and Play policies before distribution. No legal determination is made here.
