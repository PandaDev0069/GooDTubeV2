# GooDTube test report for Claude

Codex tested commit `163922a4f7a5730a65286a7e2bf026512c3a1d3e` on 2026-12-03 (JST). All 627 Jest tests and all 20 Expo Doctor checks passed. The signed-out Android standalone smoke test exercised the live YouTube website, local settings, usage tracking, and playback enforcement. Results below cover the cases observed in this session.

## Code and build checks

| Command | Exit | Result |
| --- | --- | --- |
| `npm run check` | 0 | ESLint, strict TypeScript and Prettier passed. Jest passed 32 suites and 627 tests. |
| `npm run doctor` | 0 | 20 of 20 checks passed. |
| `$env:NODE_ENV = 'production'` then `./gradlew.bat :app:assembleRelease --console=plain --offline` from `android/` | 0 | Build completed in 1m 32s. Gradle reused the up-to-date release APK. |

Jest reported 96.49% statements, 91.78% branches and 96.70% lines across files included in the report. Branch coverage was 100% for each of `access.ts`, `schedule.ts`, `dailyLimit.ts` and `usage.ts`, and 97.56% for `urlPolicy.ts`. Node `26.12.1` and npm `11.11.1` were used.

## Android environment

- Fresh app installation on an isolated `Medium_Phone_API_37.0` emulator (`emulator-5560`) using separate temporary data, Android 17 / API 37, x86_64, 1080×2400 at 420 dpi, `en-US`, Asia/Tokyo. Android System WebView `145.0.7632.218`. YouTube was signed out throughout. Android inputs and evidence were captured with ADB, UI Automator, screenshots and Android audio diagnostics.
- `android/app/build/outputs/apk/release/app-release.apk`, version `0.1.0` (code `1`), package `com.placeholder.goodtube`, local Android debug certificate. SHA-256 `5864027df8aad12320e9e29b77e0a29cd5f5a281b273e831ba52d3a5fc087b5f`. The installed release variant lacked the `DEBUGGABLE` flag and cold-launched with the device offline and no ADB reverse mapping, confirming standalone startup without Metro.

## Android UI results

| Matrix | Result | Runtime observation |
| --- | --- | --- |
| B01 / Q02 | PASS for the exercised flow | Loaded signed-out YouTube Home, searched for Big Buck Bunny, opened the standard Blender video and observed advancing frames and an active `USAGE_MEDIA` stream. Entered fullscreen, rotated to landscape, returned to portrait and used Android Back to return to the inline watch page. |
| B02 | PASS for offline and retry | With Android reporting no default network, both Reload and a force-stop/cold launch showed **Can't connect**. The accessibility tree exposed the native error actions and omitted the WebView. After reconnection, **Try again** restored the live website. |
| B03 | PARTIAL | Starting from You with **Sign in** visible, cancelling the website-data prompt preserved the page. Confirming reported success, returned Watch to the fresh signed-out Home, and retained the Usage total. No account session or synthetic storage records were used. |
| B04 | PASS for background stop and visible resume | App media streams dropped from one to zero after Home. Returning opened the same watch page with its thumbnail and Play control visible until a play gesture. Android later reported a started stream while the thumbnail remained static. Audible output after the return was inconclusive. |
| S02 | PARTIAL | The signed-out English Home and first search viewport contained no visible Shorts tab or shelf, and the standard video remained available. The live sample had no comparison run with filtering disabled. |
| W01 / W07 | PASS | Saved and enabled a one-minute daily limit, cleared test usage, and entered Watch at zero. Media was active at 49 s. At the 64 s check the app showed **Watch is blocked**, **The daily limit is reached**, and **Used: 1 min**. No WebView was exposed and active app media streams were zero. The samples establish enforcement across the threshold. |
| W03 / W07 | PASS for the exercised schedule | The editor rejected a window with zero selected days and disabled its Add action. Saved Thursday 15:00–07:00 (next day). Watch blocked during that window and the accessible UI had no WebView. Disabling the window reopened signed-out YouTube Home. |
| W06 / W08 | PASS for the exercised flows | Opened and cancelled the usage-clear dialog, then confirmed the clear and observed zero minutes on Usage. After reaching the daily limit, force-stopped and cold-launched. The app opened blocked, and Usage retained one minute used, a one-minute limit and zero remaining. |
| Q01 / Q03 | PASS for the exercised release smoke checks | Verified APK signature and embedded Android bundle. The sampled app process had zero recognizable URL/session-field patterns in React Native logs, zero Chromium source-URL matches and zero app WebView debugging sockets. The clean emulator's crash buffer contained no GooDTube records at sampling time. |

## UI observation for Claude

Pressing **Save** after editing **Minutes per day** leaves Gboard open over the bottom tabs. The confirmation is visible and Android Back dismisses the keyboard so navigation can continue. To reproduce, enter `1` in the limit field and tap **Save** while the keyboard is visible. Entering `0` and tapping **Save** showed the expected whole-number validation message.

## Coverage remaining

- Signed-in Android cases, including Japanese Shorts surfaces, login persistence and clearing an actual signed-in session, require the owner-assisted run. iPhone and physical Android were unavailable in this session.
- The direct Shorts URL cases, external-link confirmations, automatic calendar boundaries, storage fault injection on-device, and the full accessibility and supported-device matrix were outside this runtime sample. Existing automated and prior milestone evidence are recorded independently. [Acceptance matrix](04-testing.md) · [Previous Android regression](research/m6-regression.md) · [Project status](STATUS.md)

## Evidence

ADB screenshots are in `%TEMP%\GooDTubeV2-codex-qa-20261203` on this machine. Key files include `03-confirmed-offline-cold.png`, `07-youtube-visible-results.png`, `16-full-screen-landscape.png`, `19-invalid-daily-limit.png`, `24-daily-limit-blocked.png`, `25-usage-after-cold-restart.png`, `27-active-schedule-block.png` and `30-website-data-success.png`. Jest wrote its coverage report to `coverage/lcov-report/index.html`.
