# Known limitations (MVP)

What the MVP does not do, or does only within bounds. Evidence and decisions are in `docs/STATUS.md`, `docs/05-decisions-and-risks.md` and `docs/research/`.

## Platform and verification
- **iPhone acceptance checks are pending.** Earlier iPhone tests used Expo Go. The owner reported that the signed, sideloaded Release IPA runs on their iPhone. The individual native checks in `docs/IOS-TEST-CHECKLIST.md` remain open.
- **Android evidence comes from one emulator** (Pixel 10 Pro XL image, Android 17, Android System WebView 145). No physical Android phone was used.
- **GitHub releases only.** The app is published as GitHub release files (ADR-055). It has no store listing and no store review, and no build is signed for distribution.
- **Test signing.** The standalone Android APK uses the placeholder identifier `com.placeholder.goodtube` and the Expo template's debug key, which is publicly known (owner decision, ADR-044).
  - A later build with the same identifier and a different key cannot update this one; this installation must be removed first.
  - A build with a different identifier installs alongside it, with its own data.
  - Uninstalling deletes the installation's usage history, settings and sign-in.
- **Signed-in checks of M6 not run.** Japanese Shorts surfaces while signed in, sign-in kept across restarts and clearing a signed-in session were last verified in M1–M5, not after the M6 changes (owner-assisted run deferred).
- **Shorts in the standalone build** were checked on the signed-out home page only; the full surface checks ran in the development build with the same JavaScript.

## Website and sign-in
- The app shows the official mobile website, so any change to that website can change what the app shows. The app has no control over the website's content, account features or availability.
- Sign-in uses Google's own pages inside the app. Google may reject sign-in in embedded browsers at any time; the app does not work around such a rejection.
- `consent.youtube.com` and other Google hosts outside the allowlist open only in the system browser. A cookie-consent flow that needs them (for example in the EU) may not complete inside the app.
- Clearing website data works only in the Android build, and only where the Android System WebView supports it. iOS and Expo Go show that it is unavailable.
- A page that the website starts as a file download is handled by the WebView library's download handler on Android, outside the app's URL policy. The YouTube website does not offer such downloads.

## Shorts filtering
- Filtering depends on the website's current markup and URL scheme. A new Shorts surface can appear after a website change until the rule set is updated (`docs/MAINTENANCE.md`). Shorts routes stay blocked by URL even then.
- A regular watch link (`/watch?v=…`) that points to a Short plays as an ordinary video (ADR-015).
- Android: if JavaScript is busy, a Shorts page can start loading. It is hidden from the first moment and left in under a second.

## Layout
- There is no native Back, Home or Reload button (M7.2, ADR-047). Back is Android hardware back or the iOS edge swipe; the website's logo leads home. A page that loads but looks wrong has no Reload: navigate on the website, or switch away from the app and back, which reopens the page. A failed load still shows "Try again" and "Go to home page".
- On Watch in landscape the tab bar is hidden to leave the height to the video, while the website is shown. Usage, Settings and the blocked screen keep the tab bar in landscape.
- The areas around the page follow the page's expected background (ADR-049), but the website varies: its watch page is sometimes dark and sometimes has a light area below the player, and in landscape it can draw a white margin next to a dark strip. The app does not change the website to hide this.
- In dark mode the website paints its top bar white for one frame while the page first loads (measured 2026-12-03: one capture of about 0.5 s at a cold start; the app's own areas and the rest of the page are already dark). This comes from the website's first paint and cannot be fixed without changing the page.
- The website follows a change between light and dark mode only after the app restarts; until then the page keeps its previous theme next to the app's new colors.
- In dark mode the tab bar is black (`#000000`) while the website's own bottom bar is `#0F0F0F`; a hairline separates them.
- A font size, display size or language change makes Android relaunch the app's screen: the app opens on Watch, and an open schedule editor with unsaved changes is not restored.

## Ads
- No ad filtering, by owner decision (M3, ADR-020). In-stream ads and sponsored items appear when the website serves them.

## Usage tracking
- Only time with Watch in the foreground and the browser present counts. Time on Usage and Settings, in the background, with the screen locked, during an iOS interruption (Control Center, app switcher; by design, not yet verified on an iPhone) and during blocks or storage errors does not count.
- Android notification shade: pulling it down over Watch does not pause the app, so the time counts (the video keeps playing behind it).
- Android app switcher (Recents overview): while the overview is open, Android keeps the app resumed and tells it nothing, so the video keeps playing and the time counts. Leaving the overview for Home or another app pauses the app, stops playback and stops counting as usual. Detecting the overview would need a new native focus signal (decision pending; see `docs/research/m6-audit.md`).
- If the app process is killed, up to about 5 s (one checkpoint interval) plus the write time is lost. Unknown time is never added.
- If JavaScript does not run for more than 30 s while the app stays in the foreground, the whole interval is not counted (measured: a 41 s gap was not counted). If it stops for up to 30 s just as the app leaves the foreground, up to 30 s can be counted although the app was in the background (measured: about 15 s). Neither happened in normal use, where the longest gap is about 5 s. See `docs/research/m6-audit.md`.
- After an Android activity relaunch (language, font size or display size change), the previous app root may count for up to about a second before it is replaced.
- A wall-clock or time-zone change takes effect within 5 s (Android, measured). On iOS a time-zone change is unverified and may take effect only after the app restarts.

## Enforcement
- Enforcement removes the browser inside the app only. It is not parental control: it does not block YouTube in other apps or browsers, and the user can change settings, the device clock or app data (ADR-007). There is no override, snooze or tamper resistance.
- Enforcement is as punctual as JavaScript timers. A deadline that falls during a JavaScript stall takes effect when JavaScript runs again.
- If local storage stops answering, Watch becomes unavailable (fail closed) within 10 s, with Try again. If Try again does not help, the app has to be closed and reopened.
- The Android background guard needs the development or standalone build; Expo Go has no guard. On iOS the WebView is removed when the app goes to the background; whether audio stops in a native iOS build is unverified.

## Development builds only
- A Fast Refresh of well-being code reopens the Watch page at the home page.
- Metro warns "app mounted a second time" after an activity relaunch; this is expected and handled.
