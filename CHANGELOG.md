# Changelog

All notable changes to GooDTube. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Releases are published on GitHub only; the app is not in any app store.

## [1.0.1] — 2026-12-07

Android release: the Android app returns, signed with the owner's private key (ADR-056). The app's features are unchanged from 1.0.0. See the [release page](https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.1).

### Downloads

- **Android.** `GooDTube-1.0.1-android.apk`: embedded version 1.0.1 (versionCode 2), signed with the owner's upload key (certificate SHA-256 `20:E4:31:4A:…:BD:AF:AD`), not debuggable.
- **iPhone.** No new build. The unchanged v1.0.0 IPA (`GooDTube-1.0.0-ios-unsigned.ipa`) is attached to v1.0.1 as well; inside it, the version reads 0.1.0 and the identifier is `com.placeholder.goodtube`.

### Changed

- The permanent app identifier is `io.github.pandadev0069.goodtube` on Android and iOS, replacing `com.placeholder.goodtube`. On Android, 1.0.1 installs beside the withdrawn test build, with fresh settings, usage history and website sign-in.
- Version 1.0.1, build 2, so the embedded version matches the tag.
- Release builds are signed with a private upload key, through the config plugin `plugins/withReleaseSigning.js`. A release build without the key fails instead of falling back to the public debug key.

### Known issues

- Android Auto Backup is still enabled (`allowBackup`), so settings and usage history can be included in Android's system backups. This P1 review finding is open; by owner decision, it was not fixed in 1.0.1.

## [1.0.0] — 2026-12-07

First public release: the MVP, declared done by the owner on 2026-12-07 (`docs/MVP-ACCEPTANCE.md`). The binaries were built from `a16bb47`, and inside the apps the version reads 0.1.0 (build 1). See the [release page](https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.0).

### Downloads

- **Android.** `GooDTube-1.0.0-android.apk` was a release build signed with the public Android debug key (ADR-044). It was withdrawn on 2026-12-07 after the release review; a build signed with a private key will follow in a later release.
- **iPhone.** `GooDTube-1.0.0-ios-unsigned.ipa` is an unsigned Release build from GitHub Actions (ADR-054), to be signed by the user.

### Added (release)

- The owner's GooDTube launcher icon on Android (adaptive) and iOS (ADR-053, `2cff323`).
- A GitHub Actions workflow for the unsigned iPhone IPA (`a16bb47`).
- Installation instructions in `README.md`, and the MIT license (`LICENSE`).

### Added

- Expo SDK 58 / React Native 0.88 project in strict TypeScript, with lint, typecheck, format check, Jest tests, Expo Doctor and CI (M0).
- Watch: the official YouTube mobile website in a WebView, with load and error states, full screen and inline media, a native toolbar (Back, Home, Reload), Android hardware back and iOS back gestures (M1).
- Navigation policy: HTTPS only, exact host allowlist, in-app Google sign-in pages, confirmation before any other site opens in the system browser (M1).
- Layered Shorts filtering, always on: route blocking, a document-start stylesheet and page script with a versioned rule set, recovery from a Shorts page and a degraded state when filtering cannot be confirmed (M2).
- Content and ad filtering feasibility investigation; no ad filter and no toggle, by owner decision (M3, ADR-020).
- Local well-being data in SQLite with migrations: daily limit, blocked times by weekday (overnight and overlapping), seven-day usage (M4).
- Watch, Usage and Settings tabs; schedule editor; clearing usage history; clearing website data on Android development builds (M4).
- Foreground usage tracking with a monotonic clock and 5 s checkpoints, one access coordinator, and enforcement that removes the WebView, plus a native blocked screen without override (M5).
- Android `webview-guard` module that unloads website pages when the app goes to the background (M5).

### Changed (M7 native UI)

- One design system: color palettes, type, spacing, radius and size tokens, and shared components; all switches use the blue accent when on and a neutral gray when off, in light and dark (M7.1, `7d8bc2b`).
- Icons from `@expo/vector-icons` (Ionicons outline), with `expo-font` and `expo-asset` (M7.1, `7d8bc2b`).
- The browser toolbar (Back, Home, Reload) is removed: hardware back and the iOS edge swipe go back, and the website's logo leads home. The error view keeps "Try again" and "Go to home page" (M7.2).
- The tab bar shows an outline icon above each label (Watch, Usage, Settings), is 58 dp high at the default text size and grows with larger text; the Watch page gains about 39 dp (M7.2).
- In landscape the tab bar hides only over the website on Watch; Usage, Settings and the blocked screen keep it (M7.2).
- The status-bar strip and landscape side areas take the website's dark background on its watch page and in dark mode, instead of framing the page in white (M7.2).
- Blocked times: the hour and 5-minute steppers are replaced by Start and End rows that open a wheel picker with Hour (00–23) and Minute (00–59) columns, so any minute can be chosen. Done changes only the editor draft; Add or Save stores it. Works at large text sizes, in landscape and with TalkBack and VoiceOver (M7.4, ADR-050).
- The website's "Open App" button, which cannot open anything inside GooDTube, is hidden from the top bar of video pages on iPhone and Android (ADR-052).

### Fixed (M6 stabilization)

- Opening the database at start-up now has a 10 s limit, with an error screen and Try again; retries share one connection (`31fafcc`).
- Android: links that open new windows load in the main WebView, so no hidden popup WebView is left behind and a link tapped again after Cancel asks again (`e84964a`).
- A top-level page that loaded only because the Android navigation decision timed out is left at once (`5d7a696`).
- After a return from the background, the reopened page stays paused until the user touches it (`bc18956`).
- A Google sign-in page is kept, not restarted, when the app goes to the background (`90899f6`).
- Development refreshes no longer lose unsaved usage or reset tracking (`f938136`).
- An evaluation that does not finish withdraws access instead of keeping the previous decision (`0610899`).
- An Android activity relaunch (language, font size or display size change) hands over to one engine and closes the previous database connection (`8c0ed74`).
- A JavaScript stall no longer makes an evaluation time out although storage answered (`04dad18`).
- A device time-zone change applies within 5 s instead of after an app restart: the JavaScript engine kept the time zone it started with (`16d0793`).
- The screen reader no longer reaches the library's built-in error page or a page covered by a native view (`da99899`).
- Shorts rule set `2026.12.03-1`: the website's built-in Shorts tab, shown when its tab data does not load, is hidden too (`befb5f8`).
- In landscape, Usage, Settings and the schedule editor keep their content clear of the display cutout and the gesture bar; the editor also in portrait (`5525e42`).
- Blocked-time switches are named by what they control ("Use Weekdays · 22:00–07:00", "Use this blocked time"); screen readers previously announced "… on, switch, off" (`a1a0fe2`).
- Daily limit: Save is available after any edit and explains an invalid value; it was greyed out without a reason (`668b80a`).
- The Usage week chart is drawn against at least one hour, so a few minutes no longer fill a whole bar; day labels stay on one line at large font sizes (`8d6774b`).
- Touch targets are at least 48 dp: toolbar, buttons, switches, weekday chips, time steps, the minutes field and blocked-time rows (several were 27-44 dp) (`6d7b601`).
- Found by Codex QA: the delete confirmation names the saved period, not unsaved edits (`61c322c`); Close and Cancel leave an editor opened by an app link for Settings (`2c81d96`); Usage shows "less than 1 min" instead of "0 min" while time is left (`bb4a19d`); the keyboard closes after the daily limit is saved (`42b0b4e`).

### Documentation (M6)

- Standalone Android build and installation (`README.md`), maintenance guide including Shorts rule updates (`docs/MAINTENANCE.md`), known limitations, iPhone checklist, MVP acceptance record (`docs/MVP-ACCEPTANCE.md`), M6 audit and regression records (`docs/research/`).
