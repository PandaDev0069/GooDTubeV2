# Test strategy and acceptance matrix

Automated checks: strict TypeScript, lint, Jest with jest-expo and React Native Testing Library, pure policy unit tests, SQLite repository integration tests using a real compatible runtime (not just mocked DB), synthetic HTML filter fixtures, Maestro native shell flows. Device-only manual cases are mandatory for WebView rendering, Google login, media and account persistence. E2E may not introspect third-party WebView DOM; do not fake it or automate Google credentials. Run on current Android System WebView, representative minimum supported Android and iOS, and actual iPhone; record OS/WebView/build versions, locale, network and account state without identifiers. Simulators are supplemental, not media/auth proof.

| Test | IDs | Procedure / expected |
|---|---|---|
| B01 | Y01–Y03 | Cold launch, search, play standard video, seek, rotate/fullscreen/back, home/reload; no crash or stuck screen. |
| B02 | Y03,Q01 | Offline before load and during playback; reconnect/retry. External and deceptive host links denied or explicitly opened externally; no insecure scheme. |
| B03 | Y04 | Owner signs in on official website, MFA if prompted, subscriptions visible, kill/reopen, sign out/reset. Explicitly mark blocked if provider rejects. |
| B04 | Y02 | Background, resume, native route change, block mid-playback; no audio after browser unmount; no background/PiP bypass. |
| S01 | Y05 | Direct `/shorts`, `/shorts/id`, query/fragment, encoded safe variants, navigation from home/search/channel/subscriptions/recommendations/shared links/back; known route rejected, no flash where feasible. |
| S02 | Y06 | EN/JA surfaces; dynamic cards, late-rendered shelves and SPA navigation; no known Shorts shown, ordinary videos retained. |
| S03 | Y05,Y06 | Simulate rule/script failure, duplicate injection, unknown markup; degraded status, known routes denied, affected browsing stopped if core filter fails. |
| A01 | Y07 | Document permitted filtering baseline vs enabled, normal playback and login regressions, unsupported behavior; no promise of in-stream removal. |
| W01 | W01,W04 | Limit off; set 1 minute; count foreground and stop at boundary (target within 1s foreground under normal scheduling); blocked screen, audio gone, settings accessible. |
| W02 | W02 | Mon 07:00–09:00 and 17:00–20:00; 06:59 allowed, 07:00 blocked, 09:00 allowed, 17:00 blocked, 20:00 allowed. |
| W03 | W02 | Fri 23:00–Sat 02:00; Sat 01:59 blocked, 02:00 allowed; disabled window ignored, overlap/adjacency union, start=end rejected, no weekdays rejected. |
| W04 | W01–W04 | Midnight reset; 23:59:58–00:00:03 split 2s/3s across local days; test DST skipped/repeated hour and timezone changes via injected clock. |
| W05 | W03 | Watch foreground 10s then settings 20s then browser 5s = 15s; background 30s adds zero. Multiple lifecycle events add no duplicate time. |
| W06 | W03,W06 | Kill/reopen after checkpoint; prior committed usage preserved, loss bounded by measured checkpoint behavior under normal operation; migrations and atomic upsert. |
| W07 | W04 | Start app already blocked; no WebView mount. Active schedule boundary, resume while blocked, shorten limit mid-session, concurrent reasons; gate recalculates. |
| W08 | W05,W06 | Dashboard totals equal DB; seven dates including zero days; reset confirmation cancels correctly; reset data and restart. |
| W09 | W04,W06 | Simulate DB failure/slow hydration; browser fail closed, error/recovery available, no lost successful commit. |
| Q01 | Q01 | Malformed/oversized bridge data, unknown events, stale generation, unapproved origin, dangerous scheme, logs inspected for secrets. |
| Q02 | Q02 | Screen reader labels, text scaling, contrast, safe area, dark/light, portrait/fullscreen landscape, hardware back and iOS gestures. |
| Q03 | Q03 | Clean clone, npm ci, expo doctor, lint/typecheck/tests, platform builds and release-mode smoke. |

## Unit examples
- URL policy: `https://www.youtube.com/shorts/abc` blocked; `https://www.youtube.com/watch?v=abc` allowed; `https://youtube.com.evil.example/` denied; `https://evil.example/?next=youtube.com` external/denied; reject credentials, malformed URL, non-HTTPS. Check canonical encoding behavior without broad substring classification.
- Schedule: test each day bit, half-open endpoints, overnight day mask, overlaps, disabled and invalid input. Daily limit test persisted + pending totals, exact equality, disabled, negative delta rejection.
- Tracker: fake monotonic and wall clocks, duplicate AppState events, navigation blur, midnight, clock rollback, storage failures and concurrent flushes. Verify no negative usage, no duplicate count, no stale state granting access.
- Filtering: synthetic fixtures containing mixed normal videos and Shorts, dynamic inserts, locale variation, duplicate installation, navigation, cleanup and rule failure. No scraping real accounts into fixtures.

## M4 test notes (2026-12-03)
- Repositories, migrations and failure handling run against Node's built-in `node:sqlite` (`tests/support/nodeSqlite.ts`), a real SQLite engine with failure injection; expo-sqlite itself is checked on devices.
- Time zone and DST cases use IANA zones through `Intl` (`tests/support/zoneCalendar.ts`): New York, Tokyo, Lord Howe (30-minute DST) and Santiago (midnight DST).
- Screens and navigation use React Native Testing Library and `renderRouter` from `expo-router/testing-library` with test dependencies (`tests/support/wellbeingDeps.ts`). Synthetic usage appears only in tests.
- Website data reset on a device: plant a sentinel cookie, localStorage key, IndexedDB database and Cache Storage entry, clear through the Settings UI, and check that each sentinel is gone and that the page was recreated. Output contains booleans and counts only, never cookie values or URLs.

## M5 test notes (2026-12-03)
- Time is fully injected. `tests/support/fakeTime.ts` provides a wall clock, a monotonic clock and a scheduler that fires due timers in order; `suspend(ms)` moves both clocks without firing timers (a suspended process), `shiftWall`/`setWall` change only the wall clock (a manual clock change), and the test calendar can switch time zones. `createFakeLifecycle` drives `active`/`inactive`/`background`.
- `settle()` uses `setImmediate` from `node:timers`, because `renderRouter` installs Jest fake timers for the global ones.
- Tracker tests (`usageTracker.test.ts`) run against the real usage repository on `node:sqlite`, with failure injection for checkpoint writes.
- Coordinator tests (`accessCoordinator.test.ts`) cover initialization, accounting, exact limit exhaustion, schedule boundaries, midnight, overnight, DST, time-zone and manual clock changes, overlapping restrictions, write failures, clearing during a session and events that arrive during an evaluation (a tracker stub holds a read open).
- Enforcement tests (`enforcement.test.tsx`) render the real app routes with a stand-in WebView that records every mount and unmount, so they prove the browser is removed and not hidden.
- Device checks use short limits (1 minute) and temporary blocked times a few minutes ahead, and read evidence from development logs (`[usage]`, `[policy]`, `GooDTubeWebViewGuard`), `dumpsys audio` player states, the UI hierarchy (WebView present or not) and a copy of the app database read with `node:sqlite`. Outputs contain counts, times and booleans only.

## M6 test notes (2026-12-03)
- Evidence levels: **runtime** (observed on the emulator), **simulated** (a condition forced through DevTools or device settings, such as a blocked request, a manual clock or a frozen process), **unit** (Jest). Each result in `docs/research/m6-audit.md` and `docs/research/m6-regression.md` names its level.
- Simulations used: `kill -STOP`/`-CONT` on the debuggable build (JavaScript stalls), `cmd alarm set-time` and `set-timezone` (clock and zone), DevTools `Network.setBlockedURLs` (a website request failing), Wi-Fi and data off (network loss), `font_scale` 2.0, night mode and forced rotation.
- UI review: the accessibility tree from `uiautomator dump`, with touch targets measured from the bounds of every clickable or checkable native node. Text is entered only while the intended field is focused and the keyboard is shown, so a key never reaches another control.
- Standalone build checks: `pkgFlags` without `DEBUGGABLE`, no `adb reverse`, the app process log searched for `ReactNativeJS`, Chromium console lines and URL patterns (counts only), `/proc/net/unix` for a `devtools_remote` socket, `dumpsys meminfo`.
- Independent QA: Codex tested `163922a` on a separate fresh emulator (release smoke test, `docs/CODEX-TEST-REPORT.md`) and reviewed the UI (`docs/CODEX-QA-REPORT.md`); its four findings were fixed with regression tests.
- Restore every temporary setting after a run (automatic time and zone, language, font scale, theme, rotation, network, limits and blocked times).

## CI and evidence
Require passing lint, typecheck and tests for milestone completion. Target >=90% branch coverage for pure access/schedule/usage/URL policy modules, not a vanity whole-app percentage. Add regression tests for every reproduced defect. E2E for native settings and restrictions should use deterministic local test configuration; test-only controls must not ship in production. Evidence: test ID, build/commit, device, OS, locale, result PASS/FAIL/BLOCKED/NOT RUN, steps, sanitized screenshot/log reference. Never count blocked or untested as passed. Release requires both devices and owner-approved exceptions. Performance goal: no persistent UI jank during mutation bursts, no repeated WebView remount in ordinary navigation; measure rather than assume. External website startup depends on network/device; log baseline and regressions.
