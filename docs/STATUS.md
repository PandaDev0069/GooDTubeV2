# Development status — living record

Current state (2026-12-02): M0 complete and approved by the system engineer (initial commit `2d46c04`). M1 authorized and in progress (checkpoints M1.1–M1.6). M2–M6 not started. The system engineer reviews reports pasted by the owner and has no direct access to the machine or repository.

| Milestone | State | Commit | Android | iOS |
|---|---|---|---|---|
| M0 Setup | COMPLETE — APPROVED (system engineer, 2026-12-02); iOS preliminary only (Expo Go) | `2d46c04` | PASS (emulator `Pixel_10_Pro_XL`, API 37; dev build) | PRELIMINARY PASS (Expo Go, not authoritative) |
| M1 Browser/login | IN PROGRESS (authorized 2026-12-02; checkpoints M1.1–M1.6, see below) | — | NOT RUN | NOT RUN |
| M2 Shorts | NOT STARTED | — | NOT RUN | NOT RUN |
| M3 Content filter | NOT STARTED | — | NOT RUN | NOT RUN |
| M4 Policies/storage | NOT STARTED | — | NOT RUN | NOT RUN |
| M5 Enforcement | NOT STARTED | — | NOT RUN | NOT RUN |
| M6 Acceptance | NOT STARTED | — | NOT RUN | NOT RUN |

## Next step (2026-12-02)
M1 in progress, checkpoints in order: M1.1 browser foundation → M1.2 video playback → M1.3 navigation → M1.4 authentication feasibility → M1.5 session persistence (only if login succeeds) → M1.6 verification (Android emulator dev build; physical iPhone via Expo Go, preliminary). After M1, stop and submit the milestone report for system engineer review before M2. No Shorts filtering, ad blocking, background playback or well-being work in M1.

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
- Website Google login feasibility on actual native WebViews remains unverified (M1).
- Custom ad filtering scope and policy compatibility remain unresolved (M3).
- iOS: no native/dev-client build path without paid Apple Developer membership (system engineer: do not purchase yet). iOS verification is limited to Expo Go, which is preliminary only and cannot validate native-build behavior. `react-native-webview` is included in Expo Go, so M1 website smoke tests can be attempted there and must be labeled preliminary.
- App identifier `com.placeholder.goodtube` (iOS/Android) is a placeholder; owner must choose the final ID before any signing.
- No LICENSE (system engineer: do not add yet).
- Proposed defaults in requirements/ADRs await product owner changes if needed.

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
