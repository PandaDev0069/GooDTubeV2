# Maintenance

How to keep GooDTube working after the MVP: routine checks, dependency updates, the Shorts filter, the local database, the native modules and the Android build. Known limits are in `docs/KNOWN-LIMITATIONS.md`; decisions in `docs/05-decisions-and-risks.md`.

## Routine checks
Run before and after any change:

```powershell
npm ci             # clean install from package-lock.json
npm run check      # lint, typecheck, format check, Jest with coverage
npm run doctor     # Expo Doctor (pinned version)
```

A change that affects the WebView, media, sign-in, filtering or enforcement also needs a device run (`docs/04-testing.md`); Jest cannot show WebView behavior.

## Dependencies
- Keep Expo SDK packages on the versions that `npx expo install --check` accepts; add Expo-compatible packages with `npx expo install <name>`. Commit `package-lock.json` with every change.
- Take Expo patch releases in a separate commit (as in M5.0) and run the checks and an Android device run after each.
- An SDK upgrade is a project of its own: follow Expo's upgrade guide, regenerate `android/` (`npx expo prebuild --clean --platform android`), rebuild, and repeat the regression in `docs/research/m6-regression.md`.
- Do not patch third-party packages unless there is no other way. A required patch must be reproducible (`patch-package` or an equivalent in the repository), committed and explained in `docs/05-decisions-and-risks.md`. None exists today.
- `react-native-webview` behavior the app relies on (navigation decisions, the 250 ms Android decision timeout, `setSupportMultipleWindows`, the injected script timing) is described in `docs/research/m2-shorts-investigation.md` and `docs/research/m6-audit.md`. Check those notes against the library's changelog before updating it.

## Shorts filter
The filter has three layers (`docs/02-architecture.md`): route blocking in the app (`src/features/filtering/shorts/shortsUrl.ts`), a document-start stylesheet and a page script (`src/features/filtering/script/`), and a health check that pauses the page if the script does not report.

### Signs that the website changed
- Shorts items, a Shorts shelf or a Shorts tab appear on a YouTube page.
- The page is covered by "The Shorts filter isn't running" more than once (the script failed or reported a different rule version).
- Ordinary videos disappear (a selector matches too much).

Routes stay blocked by URL even when the page rules miss something, so a visible Shorts item cannot open the Shorts player.

### Investigating (development build only)
1. Use the development build (`npm run android`): WebView debugging is enabled only there.
2. Open the page in Chrome DevTools (`chrome://inspect`) and look at the structure around the Shorts item: element names, stable class names, link paths. Do not record titles, channel names, account data or URLs with queries. Never inspect Google sign-in pages.
3. If the problem appears only in a state (for example after a network drop), reproduce it in a controlled way, such as blocking one request in DevTools, and record it as simulated.

### Updating the rules
1. Change `src/features/filtering/shorts/rules.ts` only. Prefer custom element names and link paths; use a class only where the website has no element name for the item (the bottom navigation). Never classify by duration, aspect ratio or title.
2. Add synthetic markup for the new structure to `tests/fixtures/shortsMarkup.ts` (invented IDs and titles), and tests in `tests/unit/filtering/rules.test.ts` (stylesheet selectors) and `tests/unit/filtering/pageScript.test.ts` (script hiding, click blocking). Check that the new tests fail without the rule change.
3. Bump `version` (`YYYY.MM.DD-n`). The page script and the app compare it, so a stale script is reported as degraded.
4. If a route changes, update `shortsUrl.ts` and its JavaScript copy in `pageScript.ts` together; `tests/unit/filtering/pageScript.test.ts` checks that both classify the same paths alike.
5. Verify on a device: Home, search, a watch page, a channel and the bottom navigation, in English and Japanese, signed out and signed in; ordinary videos must stay visible.
6. Record the observation in `docs/research/m2-shorts-investigation.md` (surfaces table) and add a line to `CHANGELOG.md`.

Example: rule set `2026.12.03-1` added `.pivot-bar-item-tab.shorts` for the website's built-in bottom navigation tab (`befb5f8`).

### Open App button (ADR-052)
The page script adds one cosmetic rule outside the Shorts rule set: `src/features/filtering/cosmetic/openAppButton.ts`, with one selector per platform's link: `vnd.youtube:` on iOS, and only the YouTube watch link `intent://m.youtube.com/watch` on Android. Never widen the Android match to `intent:` in general: it would hide buttons for other apps. If the "Open App" button reappears on video pages, the website has changed the top bar's structure. Inspect it on the platform where it reappears: on Android in the development build (`chrome://inspect`), and on iPhone in Expo Go, because an iPhone cannot be inspected from Windows. Record only element names, classes and labels. Update the selector, update `tests/fixtures/topbarMarkup.ts`, and check that `tests/unit/filtering/openAppButton.test.ts` fails without the change. Keep the selector free of text and limited to the top bar. Repeat I-28.

## Local database
- SQLite through `expo-sqlite`; schema changes go through numbered migrations in the storage layer, with tests against `node:sqlite` (`tests/unit/storage/`). Never edit an applied migration; add a new one.
- Usage history and settings stay on the device. There is no export or backup; clearing app data in Android settings removes everything.

## Native modules
- `modules/webview-guard` (Android): unloads website pages when the app goes to the background and keeps a sign-in page (ADR-030, M6.3).
- `modules/site-data` (Android): clears the WebView's cookies, storage and cache for "Clear website data and sign out".
- Both are local Expo modules compiled into the Android build. `android/` is generated (`npx expo prebuild`) and not committed; native changes belong in `modules/` or `app.config.ts`, never only in `android/`.

## Android build
Building and installing the standalone app is described in `README.md` ("Standalone Android build"). Rebuild after any dependency, native module or configuration change; a JavaScript-only change also needs a rebuild for the standalone app, which embeds its bundle.

## Logs and privacy
- `devLog` (`src/shared/logging/devLog.ts`) is the only app log sink and writes nothing in release builds. Pass categories and small sanitized fields only: no URLs, queries, titles, account data, cookies or tokens.
- WebView debugging is enabled only in development builds (`webviewDebuggingEnabled={__DEV__}`).
- No analytics, crash upload, remote rules or network calls of the app's own.
