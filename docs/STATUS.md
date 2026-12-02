# Development status — living record

Current state (2026-12-02): M0 and M1 complete and approved by the system engineer. M2 (Shorts-free browser) authorized and in progress (checkpoints M2.1–M2.7). M3–M6 not started. The system engineer reviews reports pasted by the owner and has no direct access to the machine or repository.

| Milestone | State | Commit | Android | iOS |
|---|---|---|---|---|
| M0 Setup | COMPLETE — APPROVED (system engineer, 2026-12-02); iOS preliminary only (Expo Go) | `2d46c04` | PASS (emulator `Pixel_10_Pro_XL`, API 37; dev build) | PRELIMINARY PASS (Expo Go, not authoritative) |
| M1 Browser/login | COMPLETE — APPROVED (system engineer, 2026-12-02); Y04 clear site data deferred to M4 | `25713b2`, `c1c45fd`, `e5fe750`, `1cad562`, `a0d3b96` | PASS (emulator, dev build) | PRELIMINARY PASS (physical iPhone, Expo Go) |
| M2 Shorts | IN PROGRESS (authorized 2026-12-02; M2.1–M2.5 implemented; M2.6 runtime testing in progress) | `63057bd`, `22776d8`, `6a886dd`, `b5cc5bc` | PASS so far (signed out EN/JA, signed in EN, sign-in/out transitions on emulator) | PENDING (owner reported pass; run on current code not yet confirmed) |
| M3 Content filter | NOT STARTED | — | NOT RUN | NOT RUN |
| M4 Policies/storage | NOT STARTED | — | NOT RUN | NOT RUN |
| M5 Enforcement | NOT STARTED | — | NOT RUN | NOT RUN |
| M6 Acceptance | NOT STARTED | — | NOT RUN | NOT RUN |

## Next step (2026-12-02)
M2 in progress: M2.1 investigation of the live mobile website → M2.2 filtering architecture (`src/features/filtering/`) → M2.3 URL and navigation enforcement → M2.4 DOM filtering → M2.5 dynamic content → M2.6 testing (Android dev build, iPhone Expo Go, signed in and out, EN/JA) → M2.7 acceptance. Stop after M2 for system engineer review. No ad filtering, well-being, background playback or unrelated UI redesign in M2.

To run the Android development build on this PC: boot `Pixel_10_Pro_XL` (`emulator -avd Pixel_10_Pro_XL`), `npx expo run:android --device emulator-5554` (first native build about 3 minutes; Windows needs the CMake setup in README.md), or with an installed build `npm start` plus `adb reverse tcp:8081 tcp:8081`.

## Environment
Recorded 2026-12-02 by implementation engineer. No credentials or account identifiers.

| Item | Value | Source |
|---|---|---|
| OS | Windows 11 Home 10.0.26200, x64; PowerShell 7.7.0; i9-12900H, 32 GB RAM, Windows hypervisor present (emulator acceleration) | local inspection |
| Node / npm | Node v26.12.1 (Active LTS) / npm 11.11.1; `.node-version` pins 26.12.1; `engines.node >=22.13.0` | `node -v`, `npm -v` |
| Package manager | npm with `package-lock.json` | — |
| Git | 2.56.1.windows.1 | `git --version` |
| Expo SDK | 58 (`expo@58.1.0`), latest stable per docs.expo.dev/versions/latest | official docs, 2026-12-02 |
| React Native / React | 0.88.1 / 19.3.0 (react-dom pinned 19.3.0) | SDK 58 table |
| Reanimated / Worklets / Gesture Handler | 4.7.1 / 0.13.0 / 3.3.0 (SDK-pinned; required transitively by expo-router and expo-modules-core) | `npx expo install` |
| TypeScript | 6.0.3, `strict` + `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch` | — |
| Expo Router | 58.0.33 (routes under `src/app/`) | — |
| Test | jest 30.5.2, jest-expo 58.0.16, @testing-library/react-native 14.1.1 (SDK 58 requires Jest 30) | docs.expo.dev/develop/unit-testing |
| Lint/format | eslint 9.39.5 flat config + eslint-config-expo 58.0.4 + eslint-config-prettier 10.1.9; prettier 3.10.1 | docs.expo.dev/guides/using-eslint |
| Dev client | expo-dev-client 58.0.22 | — |
| expo-doctor | 1.21.9 (via npx, pinned in `npm run doctor`) | — |
| JDK | Microsoft OpenJDK 17.0.21.1 (winget `Microsoft.OpenJDK.17`, owner-approved UAC); machine JAVA_HOME + PATH set by MSI | `java -version` |
| Android Studio | 2026.2.2.11 (winget `Google.AndroidStudio`, owner-approved UAC) | winget |
| Android SDK | `%LOCALAPPDATA%\Android\Sdk`: Platform android-37.0, Build-Tools 36.0.0 and 37.0.0, platform-tools (adb 1.0.41 / 37.0.3), emulator, NDK 27.1.12297006, CMake 3.22.1 (ninja 1.10.2; auto-installed by Gradle, not long-path aware) and CMake 4.1.2 (ninja 1.12.1; owner-installed via Android Studio SDK Tools 2026-12-02). User env `ANDROID_HOME` + user PATH `platform-tools`, `emulator` set with owner approval | local inspection |
| Native build CMake selection | `android.cmakeVersion=4.1.2` in user-level `%USERPROFILE%\.gradle\gradle.properties` (owner-approved 2026-12-02; machine-local, not in the repo, does not affect EAS). Expo docs name 3.31.6; 4.1.2 used because it was the installed version, all native modules declare `cmake_minimum_required` ≥ 3.9 (CMake 4 removed < 3.5), and the build passes. NDK 27 toolchain files emit non-fatal "Compatibility with CMake < 3.10 will be removed" deprecation warnings | docs.expo.dev/troubleshooting/windows-long-paths, build log |
| Android emulator | AVD `Pixel_10_Pro_XL`: Android 17 / API 37, x86_64, Android System WebView `com.google.android.webview` 145.0.7632.218. (Also `Medium_Phone_API_37.0`.) No physical Android device | `adb shell getprop`, `dumpsys webviewupdate` |
| iOS | Physical iPhone, iOS 26.7.3, Expo Go from App Store (SDK 58), owner signed in to a free Expo account on device and CLI (owner-performed). No Apple Developer membership (not to be purchased per system engineer). Windows cannot run the iOS simulator/Xcode | owner, `expo whoami` (status only) |
| Network for device testing | PC Wi-Fi set to Private by owner. Firewall: existing "Node.js JavaScript Runtime" inbound allow rule changed from Public to Private profile only (owner-approved, elevated) | `Get-NetFirewallRule` |
| Not used | yarn/pnpm/bun, watchman (only SDK ≤55), WSL | — |

## Current blockers / decisions
- Y04 clear site data: deferred to M4 with W06 (approved 2026-12-02); no cookie-management dependency until then.
- Website Google login: works in the Android System WebView (emulator, dev build; M1.4). Also works on the physical iPhone in Expo Go (owner-reported, preliminary; M1.6). Not verified in an iOS native build (no Apple Developer membership).
- Custom ad filtering scope and policy compatibility remain unresolved (M3).
- iOS: no native/dev-client build path without paid Apple Developer membership (system engineer: do not purchase yet). iOS verification is limited to Expo Go, which is preliminary only and cannot validate native-build behavior. `react-native-webview` is included in Expo Go, so M1 website smoke tests can be attempted there and must be labeled preliminary.
- App identifier `com.placeholder.goodtube` (iOS/Android) is a placeholder; owner must choose the final ID before any signing.
- No LICENSE (system engineer: do not add yet).
- Proposed defaults in requirements/ADRs await product owner changes if needed.

## System engineer M1 approval and M2 authorization (2026-12-02)
M1 formally approved on the submitted report. Approved decisions:
- Y04 "clear site data" deferred to M4, together with W06 "clear all local data".
- Strict fail-closed URL parser accepted provisionally; the differential tests against WHATWG `URL` stay as regression tests.
- Background playback enforcement is implemented in M5.
- React Native WebView architecture retained.
- No cookie-management dependency for now.
- Expo Go remains the preliminary iOS verification path.

M2 authorized with these rules:
- Shorts removal is a core requirement. There is no user-facing toggle to disable it.
- Investigate the live mobile website first (M2.1) and record observed selectors, routes and platform differences. Do not use assumed or outdated selectors.
- New feature `src/features/filtering/`, kept independent of React components, with separate modules for: URL classification, selector registry, script generation, DOM observation, SPA navigation monitoring, browser integration, blocked-navigation recovery and health checks. Rule definitions are versioned.
- Navigation enforcement covers direct URLs, query strings, redirects, back/forward, new windows and client-side route changes.
  - Reuse the strict URL policy.
  - Do not rely only on `onShouldStartLoadWithRequest`, because of the Android 250 ms fail-open.
  - Evaluate native enforcement and its Expo Go implications.
  - On a Shorts route: stop interaction and playback, then recover to a safe page without loops or needless reloads.
- DOM filtering:
  - Use structural selectors and validated link patterns, not only English text or generated class names.
  - Test English and Japanese layouts.
  - Never hide videos only for short duration, vertical format or "short" in the title.
  - Inject only into approved top-level YouTube documents; never into sign-in, external or unvalidated pages.
- Dynamic content: infinite scroll, SPA transitions, refresh, back/forward, sign-in/out, remount and background/foreground. Use batched MutationObserver processing with idempotent initialization, and no full rescans, leaks or uncontrolled timers. Record unavoidable Shorts flashes as failed or partial acceptance.
- Tests: automated tests for the listed areas. Runtime tests on the Android dev build and the iPhone in Expo Go, signed in and signed out. Check M1 for regressions. Test navigation while the JS thread is busy. Report performance measurements.
- Acceptance: no Shorts on any tested surface, and no Shorts route reachable through normal navigation. Record exact steps for anything left over, and claim no more than the evidence shows.

## System engineer M0 approval and M1 authorization (2026-12-02)
M0 formally approved as reported, including the Windows CMake workaround (user-level `android.cmakeVersion`, documented in README.md). Administrative corrections requested and done: M0 marked approved, commit hash recorded, `START_PROMPT.md` references removed, CMake workaround documented in README.md, state description updated.
M1 authorized with these rules: install `react-native-webview` with Expo's compatible install command; modular browser feature under `src/features/browser/` with browser UI separated from browser logic; load `https://m.youtube.com`; loading, error and retry states; minimal UI with maximum viewing space; Android hardware back and appropriate iOS back navigation; safe external-link handling; network-interruption recovery; website-based Google login only, no bypass of Google security restrictions, no YouTube API, report an authentication blocker instead of insecure workarounds; never log credentials, cookies or tokens; tests for new logic; lint, typecheck, format, tests and Expo Doctor at checkpoints; commit at verified checkpoints; ask the owner for physical-device steps. If authentication fails, continue unrelated browser validation and report the blocker.
Still open: final app identifier (owner) before any signing.

## Approved decisions (system engineer M0 review, 2026-12-02)
Keep Expo SDK 58 and compatible versions; accept `src/app` convention; preserve the nested Git repository; keep strict TypeScript; monitor dev-dependency vulnerabilities without forced incompatible upgrades; no paid Apple services yet; no open-source license yet.

## Deviations from the suggested architecture (recorded per 02-architecture.md)
- Routes are in `src/app/` (current Expo default template convention) instead of root `app/`; features go in `src/features/`. Approved.
- Template example screens, `AGENTS.md`, template `.claude/settings.json` (enables an Expo plugin) and template LICENSE were not copied; template icons kept as placeholders.
- Removed unused template packages: `@expo/ui`, expo-device, expo-font, expo-glass-effect, expo-image, expo-symbols, expo-web-browser, react-native-web. An earlier removal of reanimated/worklets/gesture-handler was reverted: they are still installed transitively (expo-router, expo-modules-core) and must be direct dependencies so `npx expo install` pins SDK-compatible versions (transitively they had resolved to newer, unpinned 4.8.0/0.14.1/3.5.1). `react-dom@19.3.0` is retained to pin the peer pulled in by expo-router's web tabs (otherwise npm resolves 19.3.1, which conflicts with react 19.3.0).
- TypeScript 6 defaults `types` to `[]`; `tsconfig.json` declares `"types": ["jest"]` so test globals type-check.
- Git: `My_projects/` (parent) is a repository whose projects are nested repositories (gitlinks). `GooDTubeV2/.git` existed as an empty repository (no commits, branch `master`) at session start; it was preserved. The parent repository was not modified. After the approved move, the project lives outside `My_projects` at `C:\dev\GooDTubeV2`.
- `npm run start:go` uses `expo start --go` because with `expo-dev-client` installed plain `expo start` targets the development build.

## Known issues
- **RESOLVED — Windows path length (Android native build).** In `My_projects\GooDTubeV2`, `npx expo run:android` failed: `ninja: error: mkdir(CMakeFiles/worklets.dir/C_/Users/.../react-native-worklets/Common/cpp/worklets/Networking): No such file or directory`. The full directory path is 265 characters, above the 248-character Win32 directory limit; Gradle uses CMake 3.22.1 (react-native-worklets pins no version), whose ninja 1.10.2 is not long-path aware even though `LongPathsEnabled=1`. Workaround attempts: `subst W:` to project root → Expo prebuild "Couldn't find package.json up from W:\"; `subst W:` to parent → Gradle codegen "this and base files have different roots" (Node resolves subst drives back to C:). Fix approved by owner: move project to `C:\dev\GooDTubeV2` (cuts ~72 characters). Alternative not taken: newer CMake via `cmake.dir` in `android/local.properties` (unverified and lost on prebuild).
- **RESOLVED — Windows path length, second occurrence (after move to `C:\dev\GooDTubeV2`).** `npx expo run:android --device emulator-5554 --no-bundler` exit 1, BUILD FAILED in 3m 35s: `:app:buildCMakeDebug[x86_64]` → `ninja: error: Stat(rngesturehandler_codegen_autolinked_build/CMakeFiles/react_codegen_rngesturehandler_codegen.dir/C_/dev/GooDTubeV2/node_modules/react-native-gesture-handler/shared/shadowNodes/react/renderer/components/rngesturehandler_codegen/RNGestureHandlerDetectorShadowNode.cpp.o): Filename longer than 260 characters`. The worklets step that failed before now passes. Full path is 323 characters. The part below `.cxx\..._64\` alone is 266, and the project path appears twice, so no shorter folder fixes it. Root cause: AGP default CMake 3.22.1 bundles Ninja 1.10.2, which is not long-path aware. `LongPathsEnabled=1` is already set. Fix per Expo docs (docs.expo.dev/troubleshooting/windows-long-paths): Android SDK CMake 3.31.6 (bundles Ninja 1.12.1) plus `android.cmakeVersion=3.31.6` in the user-level Gradle properties; Expo SDK 57+ reads it from there for prebuild projects. Project-level alternatives (`expo-build-properties` or `android/gradle.properties`) would break EAS Linux builds unless limited to `win32`. Resolution (owner-approved): CMake 4.1.2 (Ninja 1.12.1) installed by owner in Android Studio; `android.cmakeVersion=4.1.2` set in the user-level Gradle properties; generated `android/app/.cxx`, `android/app/build` and library `node_modules/*/android/.cxx` deleted; rebuild passed (see M0 report). Residual risk: other Windows machines building this project need the same setup; NDK toolchain deprecation warnings under CMake 4 could become errors in a future CMake.
- `npm audit`: 3 moderate advisories (GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c) in `glob`/`minimatch` from Jest 30.5 dev tooling only; not shipped. Update 2026-12-02 (session 2): with the unchanged lockfile, `npm audit` now reports 20 moderate findings (affected-package count), from four advisories: the two above plus newly published minimatch GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4. Paths are via Jest 30.5 and `@expo/fingerprint` (build-host tooling, not in the app bundle). `npm audit fix --force` would downgrade Jest to 30.4.2 outside the SDK pin; not applied, per the approved monitor-only decision. `npm audit fix --force` would move Jest outside the SDK-pinned range; not applied (approved).
- Expo Go on iOS requires the user to be signed in to an Expo account on device and CLI.
- `START_PROMPT.md` (first-session prompt) was deleted by the owner on 2026-12-02 and is intentionally not committed. References in `README.md` and `docs/02-architecture.md` removed 2026-12-02.
- Repository hygiene: `.idea/` (Android Studio per-machine settings and caches) added to `.gitignore` on 2026-12-02; the two `.idea` files Android Studio had staged were unstaged (kept on disk).

## Milestone reports

### 2026-12-02 — M2 Shorts-free browser (in progress; working record, not the completion report)

Checkpoints:
- M2.1: investigation committed in `63057bd` (`docs/research/m2-shorts-investigation.md`).
- M2.2–M2.5: implementation committed in `22776d8`.
- Runtime fix committed in `6a886dd`. After a WebView remount, the document-start script ran before `<html>` existed. The install threw, but the broken instance stayed registered, so later re-injection reported healthy while nothing was filtering. Regression tests added.

Automated checks at `6a886dd`: lint, typecheck and `npm test` (12 suites, 317 tests) all exit 0.

#### Android runtime evidence (emulator `Pixel_10_Pro_XL`, API 37, WebView 145, dev build, signed out)
Inspected over the debug WebView's DevTools protocol. The inspection helper refuses any page that is not a YouTube content host, so no sign-in pages were inspected.

Surfaces (English and Japanese per-app locale; home with scroll, search with scroll, watch, channel):
- 0 visible Shorts elements on every surface.
- Flash probe (`Page.addScriptToEvaluateOnNewDocument`, per animation frame): the hiding style is present from frame 1. Shorts markup first appears at frames 28–114, and Shorts were visible in 0 frames.
- After scrolling search: 181 (EN) and 388 (JA) Shorts elements in the page, all hidden.
- Ordinary videos are visible. On channel pages the Shorts tab is hidden in EN and JA; the other tabs stay visible.

Routes:
- Full loads are vetoed (navigation-veto): `/shorts/<id>`, the shared `www` link, `/SHORTS/<id>` and `/@x/shorts`.
- Tapping a Shorts card is cancelled (blocked=click).
- `pushState`/`replaceState` to a Shorts route: detected, then the app goes back (or home without history) and recovers.
- `window.open` with a user gesture is vetoed.
- `history.forward()` into a Shorts entry is detected and the app goes back.
- Page script disposed, then the Shorts tab clicked so the website's own router navigates: native detection, then go-home in about 0.4 s.

Busy JS thread (temporary 1 s busy wait inserted into the navigation decision, removed afterwards and not committed):
- Android fail-open confirmed: the Shorts document started loading.
- The page script blocked the page at 102 ms. One play attempt was paused before `playing`; one frame was unpaused, and no Shorts frame was visible.
- Native recovery went back; the document ended at 680 ms.

Lifecycle:
- Reload, Home (WebView remount; 3 remounts) and 20 s in the background followed by resume: the filter is active and nothing is visible after scrolling.

Performance (health reports):
- Scrolled home: 417 batches, maxMs 3, totalMs 35.
- Typical batch maxMs is about 0.7 ms.

M1 regression after `6a886dd` (signed out):
- Search: results visible (34; 32 on recheck).
- Playback: unmuted, playing, advanced 3 s.
- Fullscreen enter/exit: true/true.
- Hardware back returned to `/results`.
- External page: the "Open in your browser?" prompt appeared. CANCEL (located by label) dismissed it, the app stayed in front on `/results`, and the filter was still installed.
- Sign-in and session persistence are not yet rechecked (needs the signed-in run).

Native enforcement evaluation: no native patch is needed. Even when the JS-thread decision fails open, the page script and native recovery prevent visible Shorts and playback.
- All enforcement uses WebView props and JS, so it also runs in Expo Go.
- A native change to the 250 ms fail-open would require a development build, would be Android-only, and is unnecessary on iOS, which waits for the decision (fails closed).

#### Android runtime evidence, signed in (same emulator and build; owner signed in, nothing account-specific recorded)
Probes returned only counts, paths without IDs and yes/no values. The sign-in state came from the page's own `LOGGED_IN` flag.

Surfaces, with scrolling: home, Subscriptions, You, History, Playlists, Watch later, Liked videos, search, a watch page and a public channel (`/@YouTube`, `/@YouTube/videos`).
- 0 visible Shorts on every surface, and none visible at any point while scrolling. Ordinary videos are visible.
- History: hides the Shorts shelves (`ytm-reel-shelf-renderer`) and single Shorts cards (`ytm-compact-video-renderer`).
- Channel: the Shorts tab is hidden; Home, Videos, Live, Podcasts, Playlists, Posts and Search are visible.
- The watch page plays (advanced to 25 s).

Defect found and fixed (`b5cc5bc`, rule version `2026.12.02-2`):
- On the You page, the history row (`ytm-horizontal-card-list-renderer`) holds `ytm-video-card-renderer` cards. That card type was not in the rule set, so only the Shorts links were hidden and each Short left an empty 160×48 box with its menu button.
- Fix: the card is now a container and is hidden whole, and the row stays visible.
- Fixture and tests added; both new tests fail with the old rules.
- Rechecked on the device: 0 of 11 Shorts cards visible, 5 of 5 ordinary cards and the row visible.
- A scan for link-only hiding on all the surfaces above found no other unmatched card type.

Other checks:
- Route: a direct `/shorts/<id>` load while signed in was vetoed, and the page stayed on home.
- Session persistence (M1.5 regression): after force-stop and relaunch the app is still signed in, the filter is `2026.12.02-2`, and nothing is visible after scrolling.
- Sign-out transition: signing out through the website's account switcher returned to home signed out. The filter stayed active and healthy (no degraded cover), and nothing was visible after scrolling.
- Japanese while signed in: NOT TESTED. Signed in, the website language follows the Google account setting, not the app locale. The page stayed English with the app locale set to `ja-JP`, and the owner's account settings were not changed. Japanese was verified signed out.

- Sign-in transition: the owner signed in again through the website. Afterwards the page was signed in on home and the filter `2026.12.02-2` was healthy and not blocking. No degraded cover was logged, and nothing was visible after scrolling.

iPhone (Expo Go): VERIFICATION PENDING.
- The owner reported that all iPhone checks passed. The development server log does not show which code ran.
- The only full iOS bundle was served at the start of the `--dev-client` server, followed by "`RNCWebViewModule` could not be found" errors. Later iOS entries are hot updates only, and none came after rule version `2026.12.02-2`.
- A dedicated Expo Go server (`npx expo start --go --port 8082`) was started, so the iPhone's filter health reports can be attributed to iOS.
- Not recorded as a pass until a run on the current code is confirmed.

Limitations found so far:
- Android `onCreateWindow` keeps a temporary WebView alive after a vetoed popup (library behaviour since M1.3).
- `/watch?v=<shortId>` plays a Short as an ordinary watch page; it is not treated as a Shorts route (open question).
- The platform evaluates the document-start script in every top-level document, including sign-in pages. The script returns immediately unless the page is a top-level HTTPS document on an allowed YouTube host. Tests show it changes nothing on other pages. Decision requested: is this an acceptable reading of "never inject on login pages"?
- After a per-app locale change, Android relaunches the activity, and Metro warns "app mounted a second time" (development only).

### 2026-12-02 — M1 Browser/login (complete — approved by system engineer 2026-12-02)

#### M1 completion report

- **Milestone:** M1, the website vertical slice and login spike. Checkpoints M1.1–M1.6 are done. M1 is submitted for review, and no M2 work has started.
- **Commits:**
  - `25713b2` M1.1 browser foundation
  - `c1c45fd` M1.2 video playback
  - `e5fe750` M1.3 navigation
  - `1cad562` M1.4/M1.5 sign-in and session
  - this report, in a `docs(status)` commit (see `git log`)

  These verified checkpoint commits replace the single commit the plan suggested (`feat: establish YouTube browser baseline`). The M1 authorization asked for commits at verified checkpoints.
- **Files changed** (since `8a0325e`: 21 files, +1691/−62):
  - `src/features/browser/`:
    - `components/`: BrowserScreen, YouTubeWebView, BrowserToolbar, BrowserErrorView, LoadIndicators, errorCopy
    - `hooks/useBrowserController.ts`
    - `navigation/`: urlPolicy, externalLinks
    - `state/`: browserState, loadErrors
  - `src/app/index.tsx`: the Watch screen renders BrowserScreen.
  - `src/shared/theme/colors.ts`: accent colors.
  - Tests: `tests/unit/browser/` (4 suites) and `tests/unit/watch-screen.test.tsx`.
  - `package.json` and `package-lock.json`: `react-native-webview` 14.0.1, installed with `npx expo install`.
  - `docs/STATUS.md`.

  Browser UI (the components) is separate from browser logic, which lives in the pure `navigation/` and `state/` modules plus one controller hook.
- **Commands and results** (last run 2026-12-02 on `1cad562`):
  - `npm run check`: exit 0 (lint, typecheck, Prettier check, 6 suites / 148 tests).
  - `npm run doctor`: exit 0 (20/20).
  - Android dev build `npx expo run:android --device emulator-5554 --no-bundler`: exit 0 (M1.1). Later checkpoints changed JavaScript only.
- **Android evidence:** emulator `Pixel_10_Pro_XL` (Android 17 / API 37, WebView 145), debug dev build. Details are in the per-checkpoint sections below. The evidence comes from `adb`: UI accessibility labels, audio player state, activity state and logcat. No screenshots are attached, and none were taken on sign-in or signed-in pages.
- **iOS evidence:** physical iPhone (iOS 26.7.3), Expo Go SDK 58, performed and reported by the owner (M1.6). These results are preliminary because Expo Go is not the app's native build.
- **Acceptance** (M1 gate: Y01–Y04, plus initial Q01):

| ID | Android (emulator, dev build) | iOS (iPhone, Expo Go, preliminary) | Notes |
|---|---|---|---|
| Y01 load, search, watch page, channel | PASS | PASS | — |
| Y02 playback | PASS: play with audio, pause/resume, seek (double tap), full screen in/out, rotation | PASS (same steps) | "Audio stops when access is blocked" is M5 scope (W04). Cellular UNTESTED. On Android, dragging the scrubber could not be automated, so double tap was used to seek. |
| Y03 navigation | PASS: hardware back, toolbar Back/Home/Reload, external-link prompt, offline before and after load | PASS: edge-swipe back, toolbar, external-link prompt (Cancel stays, Open goes to Safari), offline and retry | HTTP 5xx recovery is covered by unit tests only (cannot be reproduced on demand). Offline during playback UNTESTED. |
| Y04 website login | PASS: sign-in, Subscriptions tab visible, persistence (reload, new WebView, background, cold restart), sign-out persists | PASS: sign-in, persistence (Reload, Home, background, Expo Go restart), sign-out persists | **Clear site data: NOT IMPLEMENTED** (see decision 1). The owner completed sign-in; the MFA type was not recorded. The engineer did not inspect the subscription feed contents (privacy). |
| Q01 privacy and security (initial) | PASS: no URL, cookie, token or account data in the Metro log or app logcat. No custom login form, cookie access, user-agent change or injected script. Exact host allowlist; non-HTTPS denied. | Not inspected (Expo Go gives no device logs) | — |
| B04 background (preview, M5 scope) | Signed out: the website paused playback itself | UNTESTED | Premium risk: see limitations. |

- **Known limitations:**
  - Android: react-native-webview 14.0.1 allows a top-level load if the JS decision takes more than 250 ms (fails open). M2 route blocking must not rely on this callback alone.
  - Android: tapping the same external link again after Cancel shows no second prompt. The website reuses the window it named, and that bypasses `onOpenWindow`. Workaround: reload the page.
  - Pausing on background depends on the website. An account with background play (for example YouTube Premium) may keep playing. Unverified, because the test account has no Premium.
  - iOS results come from Expo Go only. A native iOS build needs an Apple Developer membership.
  - After website sign-out, Google's sign-in page still remembers the account. This is normal website behavior.
  - The typing and SPA-event workarounds for react-native-webview are listed under M1.1.
- **Decisions required:**
  1. **Y04 "clear site data".** Not built in M1. It needs a native control: react-native-webview has no cookie-clearing API (only an Android cache clear), and a cookie module would add a dependency that Expo Go may not include. Proposal: build it in M4 together with W06 "clear all local data" (settings screen, with confirmation), or approve a dependency now.
  2. **URL parser deviation (M1.1).** Accept the strict, fail-closed parser for canonical HTTPS URLs instead of adding a WHATWG URL polyfill.
  3. **Background playback guard.** Add a native-side pause or unmount on background (M5/B04 scope) instead of relying on website behavior.
  4. **Gate status.** Approve M1 with decision 1 deferred? Y04 sign-in itself passes on both platforms (iOS preliminary).
- **Recommended next step:** system engineer review of M1. On approval, start M2 (Shorts-free browser):
  - rule sets independent of the browser UI
  - a URL route guard plus a DOM layer
  - no filtering on `area: 'auth'` pages

#### M1.6 Verification — Android PASS (emulator, dev build); iOS PRELIMINARY PASS (physical iPhone, Expo Go)

Android: see the M1.1–M1.5 evidence below.

iOS setup: physical iPhone (iOS 26.7.3), Expo Go SDK 58, connected to the PC dev server over Wi-Fi. The owner ran and reported every step on 2026-12-02, without sharing screenshots or credentials.

- Y01/B01 PASS: the home page loads with the Back / Home / Reload toolbar; search works; a video plays.
- Y02 PASS: sound, pause/resume, double-tap seek, full screen in and out, rotation.
- Y03/B02 PASS:
  - A channel page opens; swiping in from the left edge goes back; toolbar Back and Home work.
  - An external description link shows a prompt naming only the site. Cancel stays in the app; Open goes to Safari.
  - Offline: Airplane mode on, Reload shows "Can't connect"; Airplane mode off, Try again brings the page back.
- Y04/B03 PASS:
  - Website sign-in works inside the app's WebView.
  - The session persists after Reload, after Home, after 30 s in another app, and after swiping Expo Go away and reopening the project.
  - Sign-out (You → Switch account → Sign out) persists after reopening.
- Limits:
  - Expo Go is not the app's native build, so native-build behavior on iOS is unverified.
  - No device logs were inspected on iOS.
  - HTTP 5xx and WebView content-process termination were not tested on iOS.

#### M1.4 Authentication feasibility and M1.5 session persistence — Android PASS (emulator); iOS PRELIMINARY PASS (see M1.6)
Commit: `1cad562` (`feat(browser): load Google sign-in pages in-app`).

Changes:
- `navigation/urlPolicy.ts`: exact sign-in hosts `accounts.google.com` and `accounts.youtube.com` load in-app (`area: 'auth'`); every other Google host stays external (prompt). Allow decisions now carry `area` (`youtube` | `auth`) so later filtering can skip sign-in pages (CLAUDE.md: no filtering scripts on login pages). No user agent change, no script injection, no cookie access.
- Tests: `urlPolicy.test.ts` adds sign-in host cases and confirms other Google hosts (for example `myaccount.google.com`, `google.com`) and look-alike hosts stay external.

Commands: `npm run check` exit 0 (6 suites, 148 tests). JS only, no native rebuild.

Method and privacy: the owner signed in personally on the emulator with the website's own sign-in. No credentials, codes, screenshots or auth URLs were requested or recorded. Signed-in state was checked by the implementation engineer with a script that reads the accessibility tree and prints only a fixed list of generic labels (for example "Sign in", "Switch account", "Google Account") and their positions; no account name, e-mail or video title was printed or stored.

Android evidence (emulator `Pixel_10_Pro_XL`, API 37, WebView 145; dev build):
- Y04/B03 sign-in PASS (owner-reported, then confirmed by labels): website "Sign in" → Google sign-in page in the app WebView → signed in. You tab shows "Switch account", "Google Account", "View channel"; no "Sign in". Home feed shows the signed-in tab bar (Subscriptions, avatar). The owner did not report an "Open in your browser?" prompt during sign-in, so the two sign-in hosts were sufficient for this flow (MFA type, if any, not recorded).
- Y04/B03 persistence PASS:
  - Toolbar Reload: still signed in.
  - Toolbar Home (new WebView instance): still signed in.
  - Background 30 s → launcher icon (same activity instance resumed) → reload: still signed in.
  - Cold restart: Home key, 2 s later `am force-stop` (process gone), relaunch: still signed in. Cookies were therefore persisted within 2 s of backgrounding.
- Y04/B03 sign-out PASS: website You → Switch account → Sign out → signed-out tab bar (no Subscriptions, no avatar), You tab shows "Sign in". After a cold restart (Home, 2 s, force-stop, relaunch) the home page still shows the signed-out tab bar.
- Q01 PASS: Metro log and `ReactNativeJS` logcat contain no sign-in host, URL path, cookie, token or account detail.
- Test coordination note: during the logout-restart check the owner was also using the emulator and started a website sign-in (Google "Check your phone" step) at the same time as the engineer's automated taps. The engineer first misattributed this to its own tap and corrected the record after the owner clarified. The signed-out result above was read before that sign-in completed. Agreed procedure from 2026-12-02: the owner does not operate the emulator during automated checks unless asked, and automated taps target elements located by label, not fixed positions.
- Observation: after website sign-out, Google still remembers the account on its sign-in page (normal website behavior; removable on that page). Relevant for shared devices; no app change proposed.
- iOS: see M1.6.
- Not tested: background playback while signed in (B04 risk from M1.2; the test account has no Premium, so the Premium risk is still unverified); session expiry over days; multiple accounts.

#### M1.3 Navigation — Android PASS (emulator); iOS NOT RUN (planned in M1.6)
Commit: `e5fe750` (`feat(browser): add back navigation, toolbar and confirmed external links`).

Changes:
- `navigation/externalLinks.ts`: confirmation prompt ("Open in your browser?") naming only the host (no path or query); "Open" hands the validated HTTPS URL to the system (`Linking.openURL`), "Cancel"/dismiss opens nothing. One prompt at a time (redirect chains do not stack dialogs).
- `useBrowserController`: external top-frame navigations are denied in the WebView and offered through the prompt; `onOpenWindow` handles new windows (`target=_blank`, `window.open`) with the same policy (allowed hosts load in the same WebView via `source`, external hosts get the prompt, other schemes are ignored). **Found while reading the library:** without `onOpenWindow`, Android hands new-window URLs to a WebView without a client, which lets the system open them without any app check. Android hardware back goes back in page history, otherwise falls through to the system (leave the app). Actions `goBack`, `reload` (falls back to the retry flow while an error is shown) and `goHome` (recreates the WebView at the home page: iOS ignores a `source` equal to the previous one; cookies and website storage are shared and unaffected; page history restarts).
- `components/BrowserToolbar.tsx`: compact 44 pt Back / Home / Reload bar with accessibility roles, hints and disabled state; hidden in landscape to leave the height to the video. iOS: `allowsBackForwardNavigationGestures` (edge swipes).
- Tests: `tests/unit/browser/browserNavigation.test.tsx` (14 tests: prompt naming host only, open/cancel, single prompt, denied schemes and sub-frames never prompt, new-window allow/external/deny, hardware back with/without history, toolbar back/reload/retry/home, landscape hides toolbar).

Commands: `npm run check` exit 0 (6 suites, 144 tests); `npm run doctor` exit 0 (20/20). No native rebuild needed (JS only).

Android evidence (same emulator and build as M1.1/M1.2, signed out):
- Y03 hardware back PASS: home → video (toolbar Back enabled) → hardware back → home (Back disabled) → hardware back at the start of history → launcher in front (system default).
- Y03 back in full screen PASS: video in website full screen → hardware back → leaves full screen and stays on the same video (no page navigation).
- Y03 toolbar PASS: Back (video → channel page), Home (fresh home page, Back disabled), Reload.
- Y01 channel PASS: channel page from a video description (tabs Home/Videos/Shorts/Playlists/Posts/Search render). Search and watch page were verified in M1.2.
- B02 external links PASS: description link `amzn.to` → prompt shows only "amzn.to"; Cancel → nothing opens, app stays in front; another external description link → prompt → Open → Chrome in front (first-run screen, not continued). Website "Open App" button (YouTube app `intent:`) → nothing happens, no prompt, app stays in front.
- B02 network interruption PASS: on a channel page, airplane mode → toolbar Reload → "Can't connect" view → airplane mode off → Try again → same channel page reloaded in place (history kept).
- Q01 (part) PASS: `ReactNativeJS` logcat has no URL, cookie or token; no new Metro errors.
- Limitation (Android): tapping the **same** external description link a second time after Cancel did not show the prompt again (a different link did). Likely the website reuses the named window that the first tap opened; navigations of that reused window do not reach `onOpenWindow` in react-native-webview 14.0.1. Workaround for the user: reload the page. Not fixable without patching the library; recorded for review.
- Not tested: iOS (gesture back, prompts), deceptive-host links from the website (covered by unit tests only), HTTP 5xx.

#### M1.2 Video playback — Android PASS (emulator); iOS NOT RUN (planned in M1.6)
Commit: `c1c45fd` `feat(browser): enable website full screen and inline media`.

Change: `YouTubeWebView` media settings: `allowsFullscreenVideo` (Android; the library default is off), `allowsInlineMediaPlayback` (iOS, like Safari on iPhone), `mediaPlaybackRequiresUserAction` (no autoplay before a user gesture), `allowsPictureInPictureMediaPlayback={false}` (library default is on for iOS; PiP would continue playback outside the app), `allowsAirPlayForMediaPlayback={false}`. Unit test asserts these props.

Android evidence (emulator `Pixel_10_Pro_XL`, API 37, WebView 145.0.7632.218, signed out, Wi-Fi). Test video: public "Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film", found through website search. Input via `adb shell input` taps and swipes; observation via screenshots and `dumpsys audio` (no audio output device on the host was checked by ear):
- Y01 search PASS: website search field, query submitted, results listed.
- Y02 playback and audio PASS: watch page plays; `dumpsys audio` shows a `USAGE_MEDIA` AAudio player in state `started` owned by the app process (`com.placeholder.goodtube`).
- Y02 pause/resume PASS: website play/pause control → paused at 0:22–0:24 with play icon; play → 0:24 advanced to 0:30. (The AAudio stream stays `started` while paused, so time display is the evidence, not audio state.)
- Y02 seek PASS: website double-tap seek on the right half → 0:11 to 0:25 within about 4 s. A single tap on the progress bar only shows a preview on the mobile site; an `adb` swipe on the bar scrolled the page instead of dragging the scrubber (automation limitation; finger drag left to owner testing).
- Y02 full screen PASS: website full-screen button → video fills the display (Android shows its "Viewing full screen" hint); rotation to landscape inside full screen fills the landscape display; website exit button → back to the portrait watch page with status bar, video still playing.
- Orientation PASS: watch page rotated to landscape (website wide layout, left safe-area inset for the camera cutout) and back; same page, no reload or WebView remount.
- Ads observed (baseline only, M3 scope): two in-stream ads before a video (one with a website Skip button) and a "Sponsored" companion with "Visit site". No filtering was attempted.
- Background (B04 preview, not an M1.2 requirement): video playing at 1:58 → Home → 10 s → app resumed: paused at 2:01; during background no audio player was registered for the app process. The pause comes from the website (it pauses when the page is hidden for a signed-out user); `RNCWebView.onHostPause()` does nothing. **Risk:** a signed-in account with background play (for example YouTube Premium on the mobile website) may keep playing. Decision for review: add a native-side background guard (M5/B04 scope) rather than rely on website behavior.
- During this run the website navigated once to a Shorts player (an automation tap after a swipe landed on a Shorts item); Shorts are not filtered before M2.

#### M1.1 Browser foundation — Android PASS (emulator); iOS NOT RUN (planned in M1.6)
Commit: `25713b2` `feat(browser): load official mobile website with load and error states`.

Implementation (`src/features/browser/`, UI separated from logic):
- `navigation/urlPolicy.ts` (pure): top-level navigation policy. Exact hosts `m.youtube.com`, `www.youtube.com`, `youtube.com` load in-app; other HTTPS hosts are classified `external` (only denied in M1.1; a confirmation flow follows in M1.3); non-HTTPS schemes (`http`, `intent`, `javascript`, `file`, `data`, `about`, app schemes), credentials, explicit ports and non-canonical hosts are denied. Sub-frames may load HTTPS (any host) and `about:blank`/`about:srcdoc` only. Sign-in hosts are added in M1.4 from observed flows.
- `state/browserState.ts` (pure reducer): first-load overlay, progress, `canGoBack`, error, retry strategy (reload in place after a successful load; recreate the WebView before the first load or after a renderer crash), generation for remounts. Holds no URL or title.
- `state/loadErrors.ts` (pure): Android `WebViewClient.ERROR_*` and iOS `NSURLErrorDomain`/`WebKitErrorDomain` codes → network / timeout / secure-connection / unknown; ignores iOS -999 (cancelled) and WebKit 102/204 (interrupted by policy / media). Main-frame HTTP 5xx shows the native error view; the website renders its own 4xx pages.
- `hooks/useBrowserController.ts`: connects events to state; drops URLs, titles and descriptions. `components/`: `YouTubeWebView` (unmodified site: no user agent override, no injected scripts, `webviewDebuggingEnabled` only in dev), `BrowserScreen` (safe area, overlays), `BrowserErrorView` (Try again / Go to home page, no URL shown, no certificate bypass), `LoadIndicators` (2 pt progress bar with accessibility role, first-load spinner).
- `src/app/index.tsx` is now a thin composition of `BrowserScreen`. Theme gained `accent`/`onAccent`.
- Dependency: `react-native-webview@14.0.1` via `npx expo install` (matches `expo/bundledNativeModules.json`).

Commands and results:
| Command | Exit | Result |
|---|---|---|
| `npx expo install react-native-webview` | 0 | 14.0.1 |
| `npm run check` | 0 | lint, typecheck, format clean; 5 suites, 129 tests passed (browser `navigation` and `state`: 100% statements/branches) |
| `npm run doctor` | 0 | 20/20 checks passed |
| `npx expo run:android --device emulator-5554 --no-bundler` | 0 | BUILD SUCCESSFUL in 1m 38s, installed |

Android evidence (emulator `Pixel_10_Pro_XL`, API 37, Android System WebView 145.0.7632.218, debug dev build, Wi-Fi via emulator, signed out, device locale default):
- B01 (part) PASS: cold launch shows the first-load spinner, then the official mobile home page (`m.youtube.com`) renders inside the safe area.
- B02 (part) PASS: airplane mode on, cold launch → "Can't connect" view (Try again / Go to home page, no URL). Try again while offline → error view again. Airplane mode off, Try again → home page loads.
- Q01 (part) PASS: `adb logcat` `ReactNativeJS` contains no URL, cookie or token (0 matches; only `Running "main"` lines). Metro log: no errors from the new build (earlier `RNCWebViewModule could not be found` errors came from the previous build without the native module while code was edited).
- NOT RUN yet: failure after a successful load (needs the reload control from M1.3), HTTP 5xx (not reproducible on demand), renderer crash (unit-tested only), dark theme, landscape.

Limitations and findings for review:
- **URL parsing deviation.** React Native 0.88's `URL` is regex based (`Libraries/Blob/URL.js`) and reports host `m.youtube.com` for `https://evil.example#@m.youtube.com` (WHATWG: `evil.example`). The policy therefore uses a strict parser that accepts only the canonical HTTPS serialization the WebView produces (lowercase ASCII/punycode host, no credentials, port, backslash, whitespace or control characters) and denies everything else. Unit tests compare every accepted host with Node's WHATWG `URL`. This replaces "standards-based URL parser" in 02-architecture.md with a fail-closed subset; decision for the system engineer: accept, or add a WHATWG polyfill dependency.
- **Android policy timeout (fails open).** react-native-webview 14.0.1 `RNCWebViewClient.shouldOverrideUrlLoading` waits at most 250 ms for the JS decision and then allows the load. If the JS thread is busy, a denied top-level navigation can load. The handler is synchronous and cheap. Relevant for the M2 Shorts route guard, which must not rely on this callback alone (DOM/SPA layers, URL re-check on navigation state change).
- **Library defaults overridden.** With the default `originWhitelist`, URLs outside the list are opened via `Linking.openURL` without confirmation and logged with `console.warn` (full URL). The app sets `originWhitelist={['*']}` so every navigation reaches the app policy.
- **Android SPA events.** `doUpdateVisitedHistory` (pushState navigation) emits load-start without load-end, so loading UI is driven by progress events, not start/end.
- **Typing bug.** `react-native-webview` 14.0.1 declares `class WebView<P = undefined>` with props `WebViewProps & P` (`never` by default); the code uses `WebView<object>` instead of casts.


### 2026-12-02 — M0 Setup (complete — approved by system engineer 2026-12-02)
Commit: `2d46c04` `chore: initialize cross-platform Expo project`.

Commands and results (run in `C:\Users\ashis\Desktop\Coding\My_projects\GooDTubeV2` unless noted):
| Command | Exit | Result |
|---|---|---|
| `npx create-expo-app@latest goodtube --template default --no-install` (scratchpad, merged manually) | 0 | SDK 58 template |
| `npm install` | 0 | first attempt ERESOLVE (react-dom 19.3.1 vs react 19.3.0); fixed by pinning react-dom 19.3.0 |
| `npx expo install expo-dev-client`; jest-expo jest @types/jest @testing-library/react-native eslint eslint-config-expo prettier eslint-config-prettier; react-native-reanimated react-native-worklets react-native-gesture-handler | 0 | dev tooling moved to devDependencies afterwards |
| `npm run lint` | 0 | no findings |
| `npm run typecheck` | 0 | first run failed (TS6 `types` default), fixed |
| `npm run format:check` | 0 | |
| `npm run test:ci` | 0 | 2 suites, 7 tests passed |
| `npx expo-doctor@1.21.9` | 0 | 20/20 checks passed (after reanimated/worklets/gesture-handler pinned) |
| `npx expo export --platform android --platform ios` | 0 | JS bundling only (not runtime evidence): android 2.4 MB, ios 2.5 MB Hermes bytecode |
| `winget install Microsoft.OpenJDK.17` / `Google.AndroidStudio` | 0 / 0 | 17.0.21.1 / 2026.2.2.11 |
| Emulator boot `Pixel_10_Pro_XL` | — | `sys.boot_completed=1`, Android 17 API 37 |
| `npx expo run:android --device emulator-5554 --no-bundler` | 1 | BUILD FAILED (ninja path length, see Known issues) |
| same via `subst W:` (project root / parent) | 1 / 1 | package.json lookup failure / Gradle "different roots" |
| `npx expo start --go` + iPhone Expo Go | — | see iOS evidence |
| (in `C:\dev\GooDTubeV2`) remove `node_modules`; `npm ci` | 0 | 1308 packages; audit 20 moderate (see Known issues) |
| `npm run check` | 0 | lint, typecheck, format clean; 2 suites, 7 tests passed |
| `npm run doctor` | 0 | 20/20 checks passed |
| `npx expo run:android --device emulator-5554 --no-bundler` (emulator `Pixel_10_Pro_XL`, API 37, already booted) | 1 | BUILD FAILED in 3m 35s: gesture-handler codegen path 323 chars > 260 (see Known issues). Worklets compile now passes |
| owner installs CMake 4.1.2 (Android Studio SDK Tools); `android.cmakeVersion=4.1.2` in user Gradle properties; delete generated `.cxx`/`build` dirs | — | `cmake --version` 4.1.2, `ninja --version` 1.12.1 |
| `npx expo run:android --device emulator-5554 --no-bundler` | 0 | BUILD SUCCESSFUL in 2m 34s; `CMAKE_COMMAND` = SDK `cmake/4.1.2`; APK installed and opened on `Pixel_10_Pro_XL` |
| `npx expo start --dev-client`; `adb reverse tcp:8081 tcp:8081`; open `exp+goodtube://expo-development-client/?url=http://localhost:8081` | — | `Android Bundled 11620ms node_modules\expo-router\entry.js (1284 modules)` |
| `npm run check`; `npm run doctor` (final, before commit) | 0 / 0 | lint, typecheck, format clean; 2 suites, 7 tests passed; doctor 20/20 |

Android evidence (emulator `Pixel_10_Pro_XL`, Android 17 / API 37, x86_64; debug development build, not a physical device): native build failed in the original path and once after the move; passed with CMake 4.1.2.
- App launch PASS: `com.placeholder.goodtube/.MainActivity` resumed; logcat `ReactNativeJS: Running "main" with {"rootTag":1,"initialProps":{},"fabric":true}`; screenshot shows the "GooDTube — Development shell" card (light theme).
- Metro connection PASS: bundle served by Metro (log line above).
- Fast Refresh PASS: subtitle in `src/app/index.tsx` changed to a test string → screenshot shows the new text within about 4 s, with no new `Running "main"` log line (no full reload). Test text reverted.
- Dev menu PASS: menu key (`adb shell input keyevent 82`) opens the Expo dev menu: app name, "Runtime version: exposdk:58.0.0", Reload / Go home, Fast Refresh toggle on. Closed.
- Screenshots are local session evidence only and were not committed.

iOS evidence (PRELIMINARY — Expo Go, not a native build): iPhone iOS 26.7.3, Expo Go (SDK 58), LAN `exp://<PC LAN IP>:8081`. Metro log: `iOS Bundled 6079ms node_modules\expo-router\entry.js (1287 modules)`. Owner observed the "GooDTube — Development shell" card. Code changed with the app open (subtitle text) → owner observed the update without manual reload (Fast Refresh PASS). Test text reverted. First connection attempt failed after the Wi-Fi profile change (firewall rule only for Public profile); fixed as recorded above.
