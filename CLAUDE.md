# GooDTube — engineering operating instructions

## Authority and scope
Product owner: user. Architecture/review: ChatGPT acting as system engineer. Implementation: Claude Code. The requirements and approved decisions in this repository are the source of truth. If they conflict, stop the affected work, record the conflict, and ask the owner for a decision. Continue independent work when possible. Do not reinterpret a blocker as a passed test.

Build a new iOS/Android application using React Native, Expo and strict TypeScript. Priority 1 is reliable YouTube website browsing, video playback, website session handling and content filtering. Priority 2 is local digital well-being. No YouTube Data API, custom Google OAuth client, private YouTube APIs, backend, proxy or custom media downloader. Do not import the old Swift project or credentials. Background playback is not in this MVP.

## Workflow
- Inspect repository, Git state, OS, toolchain, installed SDKs and credentials availability. Never delete existing files or initialize Git over a repository. Record findings in `docs/STATUS.md`.
- Verify current official documentation and select compatible stable Expo SDK, React Native, TypeScript and dependencies. Use `npx expo install` for Expo-compatible packages. Pin resolved versions via lockfile; document Node and package manager versions.
- Install missing prerequisites only with appropriate permission; do not silently modify global PATH, system security settings or install signing credentials. Print exact manual steps for anything requiring user interaction. Never request passwords or MFA codes in chat.
- Implement one gated milestone at a time in `docs/03-development-plan.md`. First make the smallest working vertical slice. Do not scaffold later phases beyond necessary interfaces.
- Before editing, write a short plan, intended files and acceptance checks. After editing, run lint, typecheck, unit tests and relevant platform tests. Review `git diff` for unrelated changes and secrets. Report actual commands and exit status. Never invent screenshots or test results.
- Commit each completed major milestone with a descriptive conventional commit, after checks. Do not commit a failed gate as completed; a clearly labeled spike commit is allowed. Never push, force-push, reset or overwrite user work without permission. Do not commit secrets, cookie exports, build outputs or personal account data.
- At each gate update `docs/STATUS.md`: commit hash (or pending), changes, verified platforms, test evidence, failures, next step, decisions needed. Prepare a concise handoff to the system engineer for review. Do not mark the MVP done if a mandatory feature is blocked.

## Engineering standards
- Feature-oriented modules, typed boundaries, dependency injection for time/storage, pure domain functions, small components. No `any` at trust boundaries; parse unknown data. No unnecessary state libraries or abstractions. No hardcoded private credentials or hidden network requests.
- Security: HTTPS only, exact host allowlist, no arbitrary script execution from bridge messages, no certificate bypass, no credential collection, no cookie extraction or cross-store cookie copying. No UA spoofing or bypassing authentication/security checks. Do not inject filtering scripts on login pages. Treat website messages as untrusted.
- Use user-facing error states and recovery, accessible controls, safe areas, dark/light themes, and real device testing. Keep WebView stable across ordinary navigation; never assume web preview represents native WebView behavior.
- For Shorts, keep rule sets independent from browser UI and test URL + DOM filtering. Do not classify every short-duration video as a Short. Block confirmed Shorts routes even if DOM filtering fails. Surface degraded state if filtering cannot be verified.
- Content/ad filtering: implement user-controlled, compliant cosmetic rules and platform-supported filtering capabilities only after scope review; never defeat anti-adblock challenges, paid restrictions, DRM, or alter media manifests. Do not claim guaranteed ad removal. If filtering affects normal playback, record and stop the affected feature. Do not silently enable Shorts to recover playback.
- Keep the project local-first. No analytics, crash-report uploads, remote rule updates or cloud account sync in MVP. Logs must omit URL query strings, tokens, cookies, account names and video history.
- For well-being, enforce gates outside the WebView; do not rely on DOM or a JS overlay to stop playback. Define foreground time clearly. Recheck on resume, midnight, settings updates and navigation. Never describe this as device-wide parental control.

## Project state (v1.0.1, 2026-12-07)
The owner declared the MVP done for personal use (`docs/MVP-ACCEPTANCE.md`). It is published on GitHub only, under the MIT license; no app store.
- **v1.0.0:** unsigned IPA (ADR-054, ADR-055). Its debug-key APK was withdrawn.
- **v1.0.1:** Android only (ADR-056). Identifier `io.github.pandadev0069.goodtube` on both platforms, version 1.0.1, build 2. Release builds are signed with the owner's private upload key through `plugins/withReleaseSigning.js`; the key and its passwords live outside the repository and must never be read, printed or committed. A release build without the key fails by design. No new IPA was built; the next one will carry the new identifier.
- **Design:** use the tokens and shared components in `src/shared/theme/` and `src/shared/components/` (ADR-045 to ADR-050). Do not add native Back/Home/Reload, overflow menus or floating buttons. Do not redesign Usage, Settings, the schedule editor, the blocked screens or branding without a new authorization.
- **Open items:** the P1 Auto Backup finding (`allowBackup` is still true; not fixed in 1.0.1 by owner decision), M7.2 landscape navigation (changes requested), the signed-in Android re-run, and the iOS checklist N-items (`docs/IOS-TEST-CHECKLIST.md`).
- **Authorization:** no new feature work, further M7 work or new release without a new authorization.
- **References:** maintenance procedures (dependencies, Shorts rules, database, native modules, logs) are in `docs/MAINTENANCE.md`. The isolated Android build, release signing and the iOS workflow are in `README.md`.

## Completion report template
Milestone / Commit / Files changed / Commands and results / Android evidence / iOS evidence / Acceptance IDs passed, failed or untested / Known limitations / Decisions required / Recommended next step.
