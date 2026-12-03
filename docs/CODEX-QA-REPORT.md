# GooDTube exploratory QA report

Written by **Codex** on 2026-12-03 (JST) for Claude.

The Android release build stopped fullscreen playback during a scheduled block, respected adjacent schedules, and reopened Watch after the daily limit reset at midnight. The run reproduced three issues in the Android UI. The clearest data-integrity issue is a delete confirmation that describes unsaved edits while removing the saved schedule.

## Reproduced defects

### Medium severity · Delete confirmation describes an unsaved schedule

1. In **Settings → Blocked times**, save Thursday `16:00–17:00`. Add Thursday `17:00–18:00` as a second period.
2. Edit the first period. Tap **Start: 5 minutes later** so the draft starts at `16:05`. Leave the change unsaved.
3. Tap **Delete blocked time**.

**Expected.** The confirmation identifies the saved Thursday `16:00–17:00` period that will be deleted, including when unsaved edits are visible behind it.

**Observed.** The confirmation names Thursday `16:05–17:00`. Cancelling the confirmation and leaving the editor preserves both saved rows. Confirming on a repeat removes Thursday `16:00–17:00` and retains Thursday `17:00–18:00`. The misleading text appeared twice. The alert formats `draft` and the action deletes by the saved `windowId`. [Schedule editor](../src/features/settings/components/ScheduleEditorScreen.tsx#L121)

Evidence files `14-delete-confirmation-shows-unsaved-draft.png`, `15-cancel-preserved-the-original-schedules.png` and `16-confirm-removed-the-original-schedule.png`.

### Medium severity · Close and Cancel do nothing after a cold launch into the schedule editor

1. Force-stop GooDTube on the test device.
2. Launch it with a schedule link that refers to a missing row. On the test emulator, run the following command.

   ```powershell
   adb -s emulator-5560 shell am start -W -a android.intent.action.VIEW -d 'goodtube:///schedule-editor?id=999999' -p com.placeholder.goodtube
   ```

3. Tap **Close** on **Blocked time not found**. Repeat with a link to a saved schedule and tap **Cancel** in the editor.

**Expected.** Both actions close the editor and take the user to a main app screen when there is no previous route.

**Observed.** **Close** left the missing-record screen in place on two cold launches. **Cancel** left the valid editor open on one cold launch. As a control, opening the missing-record link while Watch was already open allowed **Close** to return to Watch. The route's callback always calls `router.back()`. [Schedule editor route](../src/app/schedule-editor.tsx#L24)

Evidence files `02-stale-schedule-after-close.png`, `12-cold-stale-link-close-repeated.png` and `13-cold-valid-link-cancel-stays-in-editor.png`.

### Low severity · Usage shows zero remaining while Watch still has time

1. Enable a one-minute daily limit with no active schedule. On a test device, clear usage history and verify **Remaining: 1 min** on Usage.
2. Open Watch for five seconds, then return to Usage.

**Expected.** Positive time under a minute displays as seconds or as less than a minute. Zero is reserved for an exhausted limit.

**Observed.** About ten seconds after leaving Usage, including test overhead, the dashboard displayed **Used: 0 min**, **Remaining: 0 min**, **Watch is available**, and **Daily limit: Watch closes after 0 min more today**. Returning to Watch left it usable for a further ten-second sample. The same display appeared shortly after midnight reset. Both dashboard labels use a duration formatter that rounds down to whole minutes. [Usage metric](../src/features/dashboard/components/UsageScreen.tsx#L106) · [Limit summary](../src/features/dashboard/components/UsageScreen.tsx#L174)

Evidence files `20-new-day-usage-with-prior-history.png`, `21-one-minute-available-before-watch.png`, `22-available-but-remaining-label-zero.png` and `23-watch-still-available-after-zero-display.png`.

## Runtime cases

| Acceptance area | Outcome | Test and observation |
| --- | --- | --- |
| Scheduled block during fullscreen (Y02, W02, W04) | Pass | Created adjacent Thursday windows `16:00–17:00` and `17:00–18:00`. With a live YouTube video in fullscreen, set the emulator clock just before the first boundary and let it cross. One app media stream was active at `15:59:53`. The native blocked screen appeared by the `16:00:05` sample, with zero active app media streams and no accessible WebView. |
| Adjacent schedule boundary and automatic reopening (W02, W04) | Pass | Advanced the emulator near each boundary and let its clock cross. Watch was still blocked at the `17:00:05` sample and gave `18:00` as the reopening time. YouTube Home had reopened at the `18:00:12` sample. No active app media stream was reported on Home. These are observation times. |
| Cold start through an unknown app link during a block (W04) | Pass | With Thursday's second window active, an unknown `goodtube:///qa-unknown-route` link redirected to Watch, where the native blocked screen appeared without a WebView in the accessibility tree. |
| Daily limit overlapping a schedule and resetting at midnight (W01, W04, W05) | Pass for enforcement and stored usage | With the `17:00–18:00` period active and at least one minute already used, enabled a one-minute limit. Both reasons appeared, with `Tomorrow at 00:00` as the next available time. At `23:59:50` only the daily limit applied. At the `00:00:05` capture Watch had reopened, with no active app media stream. Usage preserved Thursday's one minute and showed zero whole minutes for Friday. The remaining-time display defect is recorded above. |
| Lock while playing and return to the app (Y02, W04) | Pass for lock and visible return | One app media stream was active before sleep, zero five seconds after locking. Unlock returned to the same video's static thumbnail and Play control. Android reported a started stream again despite the visible paused state. Audible output after unlock remains unverified. |

## Code checks and test environment

- `npm run check` exited `0`. Lint, strict TypeScript and formatting passed. Jest passed **627 tests in 32 suites**. `npm run doctor` exited `0` with **20 of 20 checks passing**.
- A fixed-seed schedule check compared app output with an independent minute-by-minute model for 32 weekly configurations in UTC+09:00. It passed **322,560 minute checks**, **604 checks one millisecond either side of transitions**, and **1,536 combined schedule and daily limit decisions**. The scenarios included week wrap, overnight windows, disabled windows, partial overlaps, adjacent windows, and a continuously blocked week.
- Commit `163922a4f7a5730a65286a7e2bf026512c3a1d3e`. Used the repository's existing `app-release.apk`, SHA-256 `5864027df8aad12320e9e29b77e0a29cd5f5a281b273e831ba52d3a5fc087b5f`. Fresh, isolated `Medium_Phone_API_37.0` emulator, Android 17 / API 37, WebView `145.0.7632.218`, signed out, `en-US`, Asia/Tokyo. UI actions used Android inputs against the installed APK and the live YouTube site. Boundary cases used the emulator's system clock and the normal app UI to configure schedules and limits.
- Signed-in flows, physical devices, iOS, and a complete Shorts and accessibility matrix remain open. [Project acceptance matrix](04-testing.md) · [Earlier Codex smoke report](CODEX-TEST-REPORT.md)

## Local evidence

Screenshots and the standalone `schedule-oracle.cjs` are in `%TEMP%\GooDTubeV2-codex-qa-edge-20261203`. Runtime captures include `05-after-unlock-no-gesture.png`, `07-playing-before-window.png` through `11-cold-unknown-link-respects-gate.png`, and `17-overlapping-schedule-and-daily-limit.png` through `20-new-day-usage-with-prior-history.png`. From the workspace root, rerun the model check with `node "$env:TEMP/GooDTubeV2-codex-qa-edge-20261203/schedule-oracle.cjs"`.
