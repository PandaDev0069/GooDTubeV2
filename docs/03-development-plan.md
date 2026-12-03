# Development plan — milestone gates

## Windows environment (M0)
Inspect `git status`, `git rev-parse --is-inside-work-tree`, `node -v`, `npm -v`, `git --version`, `java -version`, `adb version`, Android SDK location and `where.exe` for installed tools. Use current Expo-supported Node LTS and Android Studio/SDK/JDK versions from official documentation. Install Android Studio, SDK Platform Tools, supported SDK image, emulator with hardware virtualization or a physical Android device with USB debugging. Prefer one Windows PowerShell workspace, not mixed WSL/Windows paths. For iPhone use a physical device and Expo-supported preview; Windows cannot run the local Apple iOS simulator or Xcode. EAS cloud dev builds require account/signing/device registration as applicable; owner performs interactive sign-in. Preview QR connectivity may require same LAN or tunnel; do not expose credentials. No credentials in source.

Scaffold with current `create-expo-app` TypeScript/router template in an empty temporary directory if repo already has docs, then merge scaffold without overwriting docs. Suggested commands (verify against installed SDK):
```powershell
npx create-expo-app@latest GooDTube --template default
npx expo install react-native-webview expo-sqlite expo-dev-client
npm install zustand
npx expo install jest-expo jest @types/jest --dev
npm install --save-dev @testing-library/react-native
npx expo-doctor
npx expo start
npx expo start --dev-client
npx expo run:android
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform ios --profile development
```
Commands are examples, not verified executions. Install only milestone-needed dependencies (SQLite/Zustand can wait until M4). Use `npm ci` after initial lockfile. Configure app identifiers with owner approval before signing (e.g. `com.<owner>.goodtube` placeholder, not a final ID), scheme, icons placeholder, platform target versions supported by chosen SDK. EAS development/preview/production profiles; no production submission. Setup scripts lint, typecheck, test, test:ci; CI on pull requests and main using clean install and checks, Android build smoke as appropriate. README includes start/debug instructions. M0 gate: clean checks, Android shell runs, iOS build/preview path documented and actually tested if available. Record missing physical iOS access rather than passing iOS. Commit `chore: initialize cross-platform Expo project`.

## M1 — website vertical slice and login spike (highest risk)
Build minimal Watch screen with unmodified official website, basic native toolbar, navigation/error handling. Verify public video playback/search/fullscreen, back gestures, offline/reload, app lifecycle and browser session persistence. Test official website sign-in on both real platforms using owner-managed test account; test MFA only if prompted. Never record credentials or auth URLs. If Google rejects embedded login, document error code sanitized, platform and steps; open system browser as explicit fallback only (no promise of in-app cookies). Do not change OAuth strategy or spoof browser to bypass. Report login feasibility independently; no transition to claiming authenticated MVP without owner approval of a revised approach. Other independent tests may continue. Gate Y01–Y04, Q01 initial; report screenshots of public pages only. Commit `feat: establish YouTube browser baseline` if passed; otherwise clearly label spike.

## M2 — Shorts-free browser
Implement URL policy, SPA handling, cosmetic rule engine, fixture tests and filter status. Test before/after on home, results, subscriptions (if login works), channel pages, recommendations, shared links and route changes. Never show a known Shorts page as recovery. Record any uncovered entry paths and false positives. Gate Y05/Y06 across platforms and EN/JA; unknown markup risk remains. Commit `feat: add layered Shorts filtering`.

## M3 — content/ad filter feasibility
Review current service terms and store policy, inspect supported platform capabilities and owner-approved rules, test only allowed filtering behavior. Keep rules separate and revertible. Compare playback against baseline; document ads observed and limitations, not guaranteed elimination. Stop if protection or policy conflict occurs. Gate Y07 or obtain explicit scope revision. Commit `feat: add approved content filtering` or `docs: record content filtering feasibility`.

Outcome (approved 2026-12-02): `docs: record content filtering feasibility`. No ad filter and no toggle (ADR-020, ADR-021).

## M4 — persistence and well-being domain
Implement SQLite migrations, settings repository, usage repository, schedule/limit pure functions with injected clocks and comprehensive tests. Add settings and dashboard UI backed by real data. No enforcement claims yet. Gate storage roundtrip, migration, boundary tests, all type/lint/unit checks. Commit `feat: add local wellbeing data and policies`.

Authorized scope (system engineer, 2026-12-02), in checkpoints:
- M4.1 database and persistence: SDK-compatible expo-sqlite and Zustand; versioned migrations, repository interfaces, transactional writes, validated settings, usage session persistence, daily aggregation, safe initialization, error handling and recovery. No Google credentials, tokens, video IDs, search terms or browsing history.
- M4.2 pure policy domain: daily limit (on/off, duration), multiple recurring blocked periods with weekday selection, overnight periods (recurrence by the start day), overlaps evaluated as a union, exact start/end boundaries, reset at local midnight, time-zone and DST changes, remaining usage, current access decision and next permitted time. Background time and time in the native Usage/Settings screens never count.
- M4.3 navigation: Watch, Usage and Settings sections; browser and sign-in session preserved; no unnecessary WebView remount; navigation must not interfere with full screen; WebView lifecycle defined for M5.
- M4.4 settings: daily limit, schedule list and editor (add, edit, delete, enable, weekdays, start and end, validation and overlap information), clear usage data and clear browser site data with separate confirmations. No Shorts-filter or ad-filter toggle. Site-data clearing only through supported platform APIs; an incomplete reset is never reported as successful, and Expo Go limits are documented.
- M4.5 dashboard from persisted data: today, limit, remaining, progress, seven days, upcoming blocked periods, current policy status; honest empty state until M5 tracks usage.
- M4.6 tests (listed in the authorization) and Android plus iPhone (Expo Go) checks, with M1/M2 regression.
- M4.7 checks, checkpoint commits, documentation and a report with schema, modules, screenshots of native screens, results, limitations and decisions. No M5 tracking or enforcement before approval.

Outcome (2026-12-03): implemented and verified on Android in four commits (fd93284, f341f7d, 9c465cb, dc93cc4); the iPhone check is pending; the report in STATUS.md awaits review. Y04 is available on Android development builds only (ADR-024).

## M5 — enforcement integration
Implement lifecycle tracker, serialized flush, midnight splits, gate controller, blocked screen and browser unmount. Wire dashboard and settings changes. Test background/resume, foreground active playback at limit, overnight, settings edits, force-kill, DB failure. Gate W01–W06. Commit `feat: enforce local viewing limits and schedules`.

Authorized scope (system engineer, 2026-12-03): M5.0 Expo patch upgrade (separate commit); M5.1 central usage tracker (monotonic elapsed time, wall-clock calendar, checkpoints about every 5 s, idempotent sessions, no unknown time after termination); M5.2 single access coordinator (all inputs, deadline scheduling, fail closed before initialization); M5.3 enforcement (remove the WebView, stop media, no overlay-only blocking, background playback prevention, Settings and Usage stay available); M5.4 native blocked screen without bypass; M5.5 live dashboard; M5.6 tests and runtime verification with short limits; M5.7 checks, documentation and report. No M6 before review.

Outcome (2026-12-03): M5.0 committed as `8f3d5a0`; M5.1–M5.5 implemented and verified on Android (emulator, development build) as described in the STATUS.md M5 report. Conditionally approved by the system engineer on the Android evidence (2026-12-03); the iPhone check is deferred by the owner until MVP development is complete.

## M6 — hardening and acceptance
Complete accessibility/theme/layout, full device test matrix, performance observations, privacy/reset review, regression checks and reproducible Android/iOS development/preview builds. Run CI and capture sanitized evidence; no unsupported platform claimed. Review terms and app review requirements before any distribution. Gate all approved acceptance criteria, with explicit sign-off for any waived original requirement. Commit `chore: finalize MVP acceptance and documentation` and tag only with owner approval.

Authorized scope (system engineer, 2026-12-03; full text in STATUS.md): M6.1 outstanding defects (popup WebView leak, repeated external links, bounded storage initialization with retry, autoplay after the background, development-only lifecycle defects); M6.2 usage accounting audit (including the 30 s gap rule); M6.3 enforcement and security audit; M6.4 complete Android regression including deferred cases; M6.5 UI and usability review; M6.6 standalone Android build for personal installation (final app identifier approved by the owner before final signing, no store publication); M6.7 combined iPhone checklist (Expo Go preliminary; native iOS acceptance separate); M6.8 final documentation and acceptance report. The cross-platform MVP is not fully accepted while mandatory iOS tests remain outstanding. No post-MVP features.

Outcome (2026-12-03): M6.1–M6.3 fixed and audited; M6.4 signed-out Android regression and M6.5 UI review done, with fixes; M6.6 standalone Android build verified on the emulator (template debug key, placeholder identifier, both kept by owner decision ADR-044); M6.7 iPhone checklist written, NOT RUN (owner unavailable until MVP development is complete); M6.8 documentation and `docs/MVP-ACCEPTANCE.md`. The signed-in M6.4 cases were deferred by the owner and are NOT RUN. Approved by the system engineer on 2026-12-03 with the documented acceptance limitations. ADR-032 to ADR-043 are accepted. Test signing stays until the owner decides. All pending Android and iOS acceptance tests stay open, so the cross-platform MVP is not fully accepted.

## M7 — native UI and UX refinement
Constraints (system engineer, 2026-12-03; recorded in `docs/05-decisions-and-risks.md`):
- the YouTube website is not redesigned;
- Shorts filtering is preserved;
- tracking, enforcement, authentication and database behavior do not change;
- icons only where they add clarity;
- accessible labels and 48 dp targets;
- reusable native components rather than large UI frameworks;
- no new UI dependency before approval.

M7.0 UI audit and design preparation, with no application UI change:
- screenshots of the native screens, in light and dark, portrait and landscape, and full screen;
- an inventory of the reusable components, theme and colors, typography and spacing, icon dependencies and navigation;
- a list of visual inconsistencies and usability problems;
- submission for design review.

Stop after M7.0: the system engineer and the owner finalize the design before implementation is authorized.

Outcome (2026-12-03): the audit is in `docs/research/m7-ui-audit.md`, and the native-screen screenshots are in `docs/evidence/m7/`. Submitted for design review. No application code was changed.

M7.1 and M7.2 (system engineer authorization, 2026-12-03; M7.0 approved):
- M7.1: a shared design system: tokens for colors, type, spacing, radii and component styles; system light and dark; the blue accent; one switch style; reusable components; `@expo/vector-icons` (Ionicons outline) approved subject to SDK compatibility.
- M7.2: remove the native Back / Home / Reload toolbar without merging it elsewhere; three tabs (Watch, Usage, Settings) with outline icons and small labels; no overflow menu, floating buttons or extra top bar; hide the bar in full screen and keep immersive landscape Watch while Usage and Settings stay reachable; match the areas around the page to the website where possible; investigate the dark-mode loading flash.
- Not in scope yet: redesigning Usage, Settings, the schedule editor, the blocked screens or branding.

Outcome (2026-12-03): M7.1 committed as `7d8bc2b`; M7.2 committed separately as `7a30857`. Decisions ADR-045 to ADR-049. Verified on Android (emulator, development and standalone builds); iOS NOT RUN. Stopped after M7.2 for system engineer review.

## Review handoffs
For each milestone provide actual command logs, changed files, commit, test results per device, screenshots if useful, risk changes and questions. Owner can paste report into ChatGPT for architecture review. No automatic access to Claude session or repo is assumed. Do not parallelize feature work across unresolved foundational gates without explicit approval. Distinguish implementation complete from verified on both platforms.
