# M6.2 and M6.3 — usage accounting, enforcement and security audit

Date: 2026-12-03. Engineer: implementation engineer (Claude Code). For the system engineer's review.

## Method and evidence levels
- **Code**: reading the implementation (and, where named, the library or React Native source).
- **Unit**: Jest tests with injected clocks, timers and lifecycle, real SQLite (`node:sqlite`) and the real app routes with a stand-in WebView. They simulate; they do not prove device behaviour.
- **Runtime**: Android emulator `Pixel_10_Pro_XL` (Android 17, API 37), Android System WebView 145, development build of `com.placeholder.goodtube` with Metro. Evidence comes from development logs (`[usage]`, `[policy]`, `[browser]`, `GooDTubeWebViewGuard`), read-only DevTools queries on YouTube pages (counts, paths, booleans), the UI hierarchy, `/proc` and `dumpsys`, and a copy of the app database read with `node:sqlite`. Nothing recorded contains a URL query, title, account name or cookie.
- **iOS**: not run (owner decision); open items are in `docs/IOS-TEST-CHECKLIST.md`.

Development builds run JavaScript slower than a release build, so the timings below are pessimistic for release.

## M6.2 Usage accounting

### Clocks
- Elapsed time comes from `performance.now()`. In React Native 0.88 this is `NativePerformance::now` → `HighResTimeStamp::now()` → `std::chrono::steady_clock` (Code: `node_modules/react-native/ReactCommon/react/timing/primitives.h`, `.../webperformance/NativePerformance.cpp`). libc++ implements it with `CLOCK_MONOTONIC` on Android and `CLOCK_UPTIME_RAW` on Apple platforms. Neither advances while the device sleeps, and neither changes with the wall clock or time zone. Time asleep can therefore never be credited.
- The wall clock only decides the local date of each measured span (at its end, split at local midnight). Unit: `ignores wall-clock changes for durations`, `keeps saving after the wall clock is set back before the session start`, `splits an interval across local midnight`, `counts real elapsed time across a DST change and blocks at the local start`.
- A wall-clock or time-zone change is noticed within one 5 s watchdog evaluation (approved in M5). Unit: `detects a manual clock change within one checkpoint interval`, `applies a time-zone change at the next evaluation`. Runtime: see "Midnight, manual clock and time-zone changes"; the time-zone part needed a fix.

### Checkpoint idempotency
Each counting interval is one session with numbered checkpoints. A failed write is resent unchanged, and the repository ignores a sequence it already stored. Unit: `does not count a checkpoint twice when its reply was lost after the commit`, `keeps unsaved time after a failed write and saves it later exactly once`, `re-creates a session that disappeared without losing or doubling time`.

### Concurrent storage operations
- One engine per app process. Tracker operations run one at a time; policy evaluations run one at a time; the store keeps at most one open in progress (`31fafcc`).
- Defects found and fixed in M6.1:
  - **Fast Refresh** (development only) re-ran the provider effect. The final save failed and up to 5 s were discarded. Fixed in `f938136`. Runtime before: `write-failed code=unavailable`, 3 866 ms and 1 648 ms lost; after: `unsavedMs=0` in three refreshes.
  - **Activity relaunch** (any build): a language, font-size or display-size change makes React Native mount a second app root, with a second engine and database connection. The old connection was never closed, and both engines could count at once. Fixed in `8c0ed74`: the new engine retires the old one (stop, save, close), and connections wait up to 3 s for each other's writes (`busy_timeout`). Runtime: three relaunches, each `stopped` → `engine-replaced` → `started` → `previous-engine-closed`, one engine counting at a time.
  - **Hung evaluation**: an evaluation that never ends kept the last decision in force (a block that never ends, or a limit never enforced). Fixed in `0610899`: after 10 s access is withdrawn (storage error "did not respond in time"), and the late result is discarded. Unit only; a storage hang cannot be produced on the device without fault injection.
- A full JavaScript reload (development only): five reloads; each saved before the old instance ended. The stored total rose by the measured interval within 50 ms (for example 5.44 s counted 5 390 ms). The single `write-failed` seen in M5 was not reproduced.

### Rapid lifecycle transitions
Time is read when an event arrives, before any queued write, and repeated events are ignored. Unit: `ignores duplicate lifecycle events`, `survives rapid tab switching without overlapping or duplicate time`. Runtime: five Home/return cycles 0.7 s apart. Each background event stopped and saved counting (`unsavedMs=0`). Each return created exactly one WebView, and each foreground interval became one session (68 → 73). The total rose 14.8 s in 19.4 s, which excludes the background periods.

### Midnight, manual clock and time-zone changes
Unit coverage as above (midnight split, overnight periods, DST in New York, Lord Howe and Santiago, manual changes in both directions).

Runtime (Android emulator, automatic date and time off, clock set with `cmd alarm set-time`, zone with `cmd alarm set-timezone`):
- **Manual clock forward** 2 h 28 min to 15:59:50, during playback, with blocked times on Thursday 16:00–16:30, 16:20–17:00 and 17:00–17:10: `clock-changed` 1.1 s later; blocked at 16:00:00.152 (150 ms late, reason schedule), audio stopped; the blocked screen gave "Today at 17:10" (the union of the overlapping and adjacent periods). The jump added no usage.
- **Overlap and adjacency**: across 16:30 and 17:00 Watch stayed blocked with no decision change; at 17:10:00.010 it was allowed (9 ms) and reopened at the home page with nothing playing.
- **Manual clock back** into a blocked period (17:10 → 16:10): blocked 4.06 s later by the watchdog. Back to the real time: allowed 1.5 s later.
- **Time-zone change: defect found and fixed.** Switching the device from Asia/Tokyo to Europe/London (local time 04:35 Thursday, inside the 22:00–07:00 weekday period) had no effect within 60 s. A JavaScript reload in the same process was blocked at once. Cause: Hermes fixes the local zone of `Date` when the runtime starts. A temporary probe showed `getTimezoneOffset()` still at the old zone while `Intl` reported the new zone and its correct offset (about 0.2 ms per lookup, 0.4 ms per zone read). In a release build, a time-zone change would have applied only after the app restarted. Fix: the device calendar reads the zone from `Intl` for every evaluation and takes offsets from an `Intl` formatter for that zone, cached at quarter-hour boundaries (one evaluation needs 150–300 offset lookups). After the fix, Tokyo → London: `utc-offset-changed minutes=-540` and blocked 2.7 s later ("Today at 07:00", London time); London → Tokyo: allowed 2.6 s later. iOS uses Hermes too; whether its `Intl` reports a zone change without a restart is unverified (iPhone checklist I-25).

### Process termination
Time after the last saved checkpoint is lost: at most one checkpoint interval (5 s) plus the write time, under normal checkpoint operation. The open session is closed at its last checkpoint on the next start. Unit: `recovers after a process kill with the loss bounded by one checkpoint interval`, `closes a session left open by a killed process at its last checkpoint`. Runtime (M5): kill and reopen. Runtime (M6, incidental): the system killed the app for an ANR (see scenario C) 225 ms after it had saved, and the database had no open session afterwards.

### Clearing usage during a session
Measured time before the clear is discarded and counting continues. Unit: `discards time before clearing usage and keeps counting afterwards`, `clears usage during an active session without counting anything twice`.

### Long JavaScript stalls and the 30 s gap rule
The tracker measures the running interval at every evaluation (at least every 5 s) and at every lifecycle event. If more than 30 s pass between two measurements, the whole span is treated as unknown and not counted (`MAX_OBSERVATION_GAP_MS`).

Runtime measurement. The whole app process was frozen with `kill -STOP` / `kill -CONT` (possible in the debuggable build through `run-as`). For the tracker this looks like a JavaScript stall with no lifecycle event, which is the case the rule exists for.

| Scenario | Result |
|---|---|
| Normal operation (checkpoint every 5 s) | Longest gap between two measurements 4 904–5 034 ms in every short counting interval logged today; 8 373 ms in the 10-minute session below |
| A. 40 s freeze, app in the foreground on Watch | `gap-not-counted ms=41162` (the freeze plus 1.2 s since the last measurement). Across 52.6 s the stored total rose 10.1 s; the rest was the unsaved tail. Undercount: the whole 41.2 s |
| B. 20 s freeze, app in the foreground | Not logged as a gap; across 32.4 s the total rose 31.2 s. The 20 s were credited |
| C. 20 s freeze, Home pressed 5 s into it | The app handled its background event only after it continued, so the full 20 s gap was credited: about 15 s counted while the app was in the background. Overcount: about 15 s. Test artifact: freezing the main thread caused an ANR, and Android killed the app 225 ms after it saved |

Long playback session (runtime, 12:59–13:10 local): continuous playback on Watch for about 10 minutes, then Home.
- Between a database read during counting and the background event 604 s later, the stored total rose 606.4 s. The first read did not include up to 5 s of time not yet saved, so the result agrees with the foreground time within one checkpoint interval. The background event saved everything (`unsavedMs=0`).
- The longest gap between two measurements was 8 373 ms; the cause was not determined (no test run or build was running on the PC). It is well below 30 s, so it was counted.
- Memory: app process PSS 369 → 373 MB, native heap about 143 MB at the end; WebView renderer RSS 300 → 319 MB. No growth that suggests a leak over 10 minutes.
- After Home: the guard unloaded the page and the app's only audio player was `stopped`.

Findings:
- A gap over 30 s is never credited, even if the user kept watching. The undercount equals the stall. Deadlines are also late by the stall, because their timers cannot fire either.
- A gap of up to 30 s is credited in full, even if the app left the foreground during it. The overcount is at most 30 s per occurrence, and needs a stall exactly when the app leaves the foreground.
- Neither case occurred in normal operation: the longest normal gap was about 5.0 s, six times below the threshold.

Options for the system engineer:
1. Keep 30 s (current, approved in M5).
2. Lower it to 15 s. That is still three normal gaps, and it halves the worst overcount. More 15–30 s stalls would be uncounted.
3. Post-MVP: a native foreground signal. The Android `webview-guard` module already sees the activity pause and resume; it could record those times with the same monotonic clock, so a stalled interval is credited exactly in both directions. iOS needs the equivalent. Not built (no post-MVP features).

Recommendation: keep 30 s for the MVP and document both error bounds (`docs/KNOWN-LIMITATIONS.md`).

## M6.3 Enforcement and security

| Area | Mechanism | Evidence | Remaining risk |
|---|---|---|---|
| Watch entry points | Only the Watch tab renders the browser, and only through the gate. Usage and Settings never create a WebView. | Unit: `never mounts the browser when the app starts blocked`, `keeps Usage and Settings available while Watch is blocked`. Runtime (M5) | — |
| Deep links and unknown routes | Android intent filter for the `goodtube` scheme only (and `exp+goodtube` in development builds); no `http(s)` app links. Unknown paths go to the gated Watch tab. | Code (`app.config.ts`, generated manifest). Unit: `sends unknown app links to the gated Watch tab` | iOS native: N-03 in the iPhone checklist |
| Back navigation | Hardware back and the toolbar move through website history only while Watch is focused. A block removes the WebView with its history, so Back cannot reach a page after a block. Back from a sign-in page returns to YouTube. | Unit: browser navigation tests. Runtime: Back from the sign-in page → `/feed/library` | — |
| Popups and new windows | Android: `setSupportMultipleWindows={false}` loads `target=_blank` and `window.open` in the main WebView, through the same policy (no hidden second WebView). iOS: `onOpenWindow` applies the policy. | Runtime (`e84964a`): one page target throughout (before the fix, a second never-attached page per popup). Unit: new-window tests | iOS: I-08 |
| Android decision timeout | The library allows a navigation if JavaScript does not answer within 250 ms. Every reported top-level page is checked again; a page the policy would not load is stopped and left (Back, or Home without history). | Runtime (`5d7a696`, with a simulated 1 s stall): the external page was left 0.75 s after it started loading. Unit: `pages loaded despite the policy` | The page can render for under a second. The bridge gives it no effect beyond filter-status messages (below) |
| External URL validation | Strict parser: `https` only; exact host allowlist; no credentials, ports or encoded hosts. Other HTTPS hosts open in the system browser only after confirmation; other schemes are denied. | Unit: `urlPolicy.test.ts` (including WHATWG host agreement). Runtime (M1, M6.1): Cancel works repeatedly | — |
| Sign-in page isolation | Sign-in hosts are allowed only as top-level pages. The document-start script exits at once off YouTube hosts (ADR-014). No other script is sent to a sign-in page (`90899f6`). The background guard keeps a sign-in page instead of restarting it (`90899f6`). DevTools inspection refuses non-YouTube pages. | Runtime: guard logged `kept 1 sign-in page(s)`; no new WebView on return; page still on the sign-in host. Unit: suspension and guard-host tests | iOS: I-06 |
| Untrusted WebView messages | Only strings up to 2 048 characters with a known type and validated fields are accepted. A message can only report filter health, show a notice, or hint at a route, which the app checks against the URL the WebView itself reports. No message can navigate, run script, change settings or access. The origin is not checked: on Android the bridge is visible to every frame, and the reported URL is the top page's. | Unit: `filterMessages.test.ts` (Q01) | A page could send a false "filter healthy" report and hide the degraded banner. Route blocking does not depend on it |
| Background playback | Android: the `webview-guard` module unloads every page (except sign-in) as the activity pauses, and the WebView is removed until access is confirmed. The page reopened on return holds its media until the first touch (`bc18956`). iOS: the WebView is removed when the app goes to the background; there is no native guard. | Runtime (M5): `dumpsys audio` with no playing players after Home. Runtime (M6.1): after a return, the video paused and unmuted at 0.0 s until a tap | iOS: I-18, I-19 check Now Playing as well as sound. Expo Go may itself allow background audio, so only a native build (N-02) can prove it |
| Full-screen termination | A block removes the WebView, which ends full screen. | Runtime (M5): limit reached in full screen | iOS: I-15 |
| Shorts failure recovery | Shorts routes are blocked by URL whether or not the page script works. If the script fails, Watch shows the degraded state; a Shorts page that loads anyway is left. | Unit: filtering suites. Runtime (M2) | Unknown future markup (`docs/MAINTENANCE.md`) |
| Guard scope | The guard only touches `android.webkit.WebView` instances of the app's own activity, and the app has no other WebView. It acts on activity pause only, keeps sign-in pages, and reads nothing from pages except the sign-in host check. | Code. Runtime: `unloaded 1, kept 0` on YouTube; `unloaded 0, kept 1` on sign-in | The guard also runs when a configuration change relaunches the activity; that page is reopened anyway |
| Website downloads (Android) | The library's download handler is active; a page could start a file download outside the URL policy. The YouTube website does not offer downloads to this browser. | Code (react-native-webview `RNCWebViewManagerImpl`) | Not removable without patching the library; documented |

### Foreground interruptions (runtime, Android emulator)
| Interruption | Lifecycle seen by the app | Result |
|---|---|---|
| Notification shade pulled down over Watch for 12 s | None: the activity stays resumed | The video keeps playing behind the shade and the time counts. Expected for Android; documented |
| App switcher (Recents overview), 4–8 s | None: the activity stays `RESUMED` and visible while window focus moves to the launcher | Audio and counting continue while the overview is open (player `started`). Home from the overview pauses the activity: the guard unloads the page, the policy sees `background`, counting stops and the player is `stopped`. The app-switch key pressed again gives focus back to the app without any lifecycle event. Reopening the app with an activity start from the overview caused a 0.5 s `background`/`active` pair and the page reopened held (paused at 0.0 s). Tapping the app's card was not tested |
| Screen lock during playback for 20 s | `background` | Guard `unloaded 1`; counting stopped and saved; no audio player of the app after 20 s. After unlock: a new WebView (`holdMedia=true`), the video page reopened paused at 0.0 s, and it played only after a tap |
| Rapid resume (five Home/return cycles 0.7 s apart) | `background`/`active` each time | See "Rapid lifecycle transitions": one WebView and one session per return, no overlap |

Finding: the overview is the one interruption where the app keeps playing and counting while the user is not looking at it. Android reports no lifecycle change to React Native until the user leaves the overview, so the JavaScript policy cannot see it. A native window-focus signal (the `webview-guard` module could report `onWindowFocusChanged`) would detect it. That is a new capability, so it is not built in M6.

Decision for the system engineer: accept this for the MVP (documented in `docs/KNOWN-LIMITATIONS.md`), or approve a focus signal as a post-MVP item.

## Changes made during the audit
- `bc18956`, `90899f6`, `f938136`, `0610899` and `8c0ed74` (above).
- `04dad18` (follow-up to `0610899`, found by review of the stall scenarios): the 10 s evaluation limit is itself a timer, so after a JavaScript stall it can fire before the storage reply that arrived meanwhile is processed, giving a false "did not respond in time" error and a browser reload. A timer that fires more than 2 s late (monotonic clock) now logs `evaluation-timer-late` and gives the evaluation another period; a real hang is still withdrawn one period later. Unit only (simulated 40 s freeze during a held write): `does not time out an evaluation after a JavaScript stall`, `still times out after a stall`. Not reproducible on the device on demand: evaluations take milliseconds, and the four device freezes produced no `evaluation-timeout`.
- `b2dd48d`: Jest allows 20 s per test. The first router render in a suite took over 5 s while the emulator played video; idle it takes 0.85–2.9 s.
- A development-only `longestGapMs` field in the tracker's `counting-stopped` log, used for these measurements. `devLog` writes nothing in release builds.
