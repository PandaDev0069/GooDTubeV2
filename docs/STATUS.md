# Development status — living record

Current state (2026-12-07): the product owner declared the MVP done for now, for personal use (`docs/MVP-ACCEPTANCE.md`). The system engineer verified the published v1.0.1 APK and closed the Android release-signing finding for that version. The v1.0.0 IPA remains the iPhone download and works on the owner's iPhone by their report. P1 Android Auto Backup, M7.2 landscape navigation, the signed-in Android re-run and the remaining iPhone checklist items are open.

State on 2026-12-03: M0–M3 are approved. M3 ended with the exclusion of ad filtering (ADR-020 and ADR-021). M4 and M5 are conditionally approved on Android evidence. M6 was approved with documented limitations. The signed-in Android re-run and iPhone acceptance are still open (`docs/MVP-ACCEPTANCE.md`). M7.0 is approved, M7.1 is conditionally approved, and M7.2 needs a landscape navigation correction. The system engineer reviewed the source, commits and device results directly. The onboarding review also reopened the local-only storage check because the release APK allows Android Auto Backup.

| Milestone | State | Commit | Android | iOS |
|---|---|---|---|---|
| M0 Setup | COMPLETE — APPROVED (system engineer, 2026-12-02); iOS preliminary only (Expo Go) | `2d46c04` | PASS (emulator `Pixel_10_Pro_XL`, API 37; dev build) | PRELIMINARY PASS (Expo Go, not authoritative) |
| M1 Browser/login | COMPLETE — APPROVED (system engineer, 2026-12-02); Y04 clear site data deferred to M4 | `25713b2`, `c1c45fd`, `e5fe750`, `1cad562`, `a0d3b96` | PASS (emulator, dev build) | PRELIMINARY PASS (physical iPhone, Expo Go) |
| M2 Shorts | COMPLETE — APPROVED (system engineer, 2026-12-02); signed-in JA, direct iOS Shorts URLs and the Android popup leak deferred to M6 | `63057bd`, `22776d8`, `6a886dd`, `b5cc5bc` (+ docs) | PASS (emulator, dev build; signed-in JA untested) | PRELIMINARY PASS (physical iPhone, Expo Go) |
| M3 Content filter | COMPLETE (feasibility only) — APPROVED (system engineer, 2026-12-02); Y07 not implemented by owner decision (ADR-020) | `deef191`, `73abe06` | Survey done (emulator, dev build; signed in and out, EN and JA) | Owner-reported: no ads seen (Expo Go, preliminary) |
| M4 Policies/storage | CONDITIONALLY APPROVED (system engineer, 2026-12-03); iPhone check pending | `fd93284`, `f341f7d`, `9c465cb`, `dc93cc4` (+ docs) | PASS (emulator, dev build, signed out) | NOT RUN (owner-assisted Expo Go check pending) |
| M5 Enforcement | CONDITIONALLY APPROVED (system engineer, 2026-12-03); iPhone check deferred (owner) | `8f3d5a0` (M5.0), `0827143` (+ docs) | PASS (emulator, dev build; signed in and out) | NOT RUN (deferred by owner until MVP development is complete) |
| M6 Acceptance | APPROVED WITH DOCUMENTED LIMITATIONS (system engineer, 2026-12-03); signed-in M6.4 re-run and M6.7 iPhone checklist stay open | `31fafcc` … `bbdcfa3` (see M6 report) | PASS (emulator; development and standalone builds; signed out; signed-in re-run NOT RUN) | NOT RUN |
| M7.0 UI audit | APPROVED (system engineer, 2026-12-03); no application code changed | `f21ecf0` | Screenshots captured (emulator, standalone build, signed out) | NOT RUN (no iOS capture) |
| M7.1 Design system | CONDITIONALLY APPROVED (2026-12-03) | `7d8bc2b` | Verified on the signed-out standalone emulator and in automated checks | NOT RUN |
| M7.2 Native navigation | CHANGES REQUESTED (2026-12-03) | `7a30857` (`b6628f8` for docs and evidence) | Portrait tabs and toolbar removal verified. Usage and Settings are unreachable from ordinary landscape Watch. Signed-in re-run NOT RUN. | NOT RUN |
| M7.4 Blocked-time wheel picker | CONDITIONALLY APPROVED FOR ANDROID (2026-12-06). Owner approved ADR-050 for Android only. | `58e0485`; corrections `7a7d977`, `5f80317`; handoff `001e921` | Rotation and interrupted-drag fixes independently verified on the standalone emulator. TalkBack adjustment NOT RUN. | ADR-051 reviewed in source. Expo Go checks I-26 and I-27 NOT RUN. |
| Open App button (ADR-052) | `08d666e` APPROVED FOR THE VERIFIED IPHONE SCOPE. `67fc0a7` APPROVED FOR SIGNED-OUT ANDROID (2026-12-06). | `08d666e`; handoff `2e7c52c`; Android extension `bd39f98` (docs `5faf03d`, `e86ddfd`); correction `67fc0a7` (handoff `16bdaf9`) | System engineer verified the hash-matched standalone APK signed out, including playback, suggested-video navigation, Back and Home. Signed-in Android: owner-reported PASS (2026-12-06). | Owner-verified I-28 in Expo Go (iOS 18.7, signed in, English) on `08d666e`. After the shared-script changes: owner-reported PASS signed in and signed out (2026-12-06). |
| Icon and packaging (ADR-053, ADR-054) | DONE, awaiting system engineer review (2026-12-06) | `2cff323` (icon), `a16bb47` (IPA workflow); docs in the commit after `a16bb47` | Test APK built from `a16bb47` with a clean prebuild. apksigner and non-debuggable checks passed. Isolated emulator (signed out): icon, launch without Metro, playback, Shorts filtering, blocked time. | Unsigned Release IPA from GitHub Actions run `47661348458`; checks in the workflow and locally passed. Owner-reported: works on their iPhone (2026-12-07). |
| MVP | DONE FOR NOW, owner decision (2026-12-07); open items listed in `docs/MVP-ACCEPTANCE.md` | — | See above and M6 | Native IPA owner-reported working; checklist items not reported individually |
| Release v1.0.0 (ADR-055) | PUBLISHED ON GITHUB (2026-12-07) with the `a16bb47` binaries; MIT license | Tag `v1.0.0` | Test-signed APK (public debug key), withdrawn from the release on 2026-12-07 after review | Unsigned IPA |
| Release v1.0.1 (ADR-056) | PUBLISHED AND ARTIFACT VERIFIED (2026-12-07). Android release-signing finding closed. P1 Auto Backup open. | Tag `v1.0.1` (`394bc7c`) | System engineer verified the published APK's checksum, signature and metadata. Programmer's isolated emulator smoke test passed signed out. | v1.0.0 IPA stays current |

## Next step (2026-12-07)
Prioritize the P1 Android Auto Backup correction when the owner authorizes more work. M7.2 needs Watch, Usage and Settings to be reachable from ordinary landscape Watch outside full-screen playback. The signed-in Android re-run covers Japanese Shorts surfaces, sign-in across restarts and clearing a signed-in session. The remaining iPhone checklist and further M7 work stay open.

To run the Android development build on this PC: boot `Pixel_10_Pro_XL` (`emulator -avd Pixel_10_Pro_XL`), `npx expo run:android --device emulator-5554` (first native build about 3 minutes; Windows needs the CMake setup in README.md), or with an installed build `npm start` plus `adb reverse tcp:8081 tcp:8081`.

## System engineer onboarding review (2026-12-03)

- Reviewed `b6628f8`. `npm run check` passed lint, strict TypeScript, formatting and all 673 Jest tests in 35 suites. Expo Doctor passed 20 of 20 checks. A clean dependency install at the M6 snapshot `bbdcfa3` reproduced 633 tests in 32 suites and Expo Doctor 20 of 20. Android and iOS JavaScript exports passed. The incremental offline Android release build succeeded and retained the same APK fingerprint (`25030c2669a38fc58f78fea5af1827e9c01f962d68cfd592aa7f590333fcd0d1`).
- The standalone APK launched without a Metro connection on an isolated, signed-out `Medium_Phone_API_37.0` emulator with Android System WebView 145. The three tabs displayed in light and dark. Cold offline startup and Try again worked in dark mode at 2× text. A public video played, Android Back exited full screen and then returned to search. A one-minute limit removed the WebView and stopped the active media stream during landscape playback. On cold restart the block persisted.
- Usage and Settings showed the bar in landscape when opened first. Ordinary landscape Watch, including the offline error, provided no way to tap either tab. The existing test enters Usage programmatically and misses the blocked path from Watch. Local run evidence is in `%TEMP%\GooDTube-onboarding-20261203-191914`.
- ADR-045 and ADR-046 are accepted for the M7.1 implementation, with iPhone UI verification still due. ADR-047's toolbar removal and recovery design are accepted, with iOS gestures still due. ADR-048 needs revision for landscape access. ADR-049 is acceptable for the current native color treatment. The reviewed flash capture places the white strip inside the website area while the native edges are dark.
- P1 privacy finding, predating M7. The release manifest permits Android Auto Backup and the well-being database uses the default Expo SQLite directory, which is eligible for backup. No actual upload was tested or observed. Verify iOS backup exclusions before making a native iOS local-only claim. [Android Auto Backup](https://developer.android.com/identity/data/autobackup) · [Apple file storage and backups](https://developer.apple.com/documentation/foundation/using-the-file-system-effectively)
- P2 browser hardening, predating M7. Filter bridge messages lack a current-page and WebView-generation check. An untrusted version string is sent to development logs before comparison with the rule version. Keep URL enforcement independent of filter reports and log only trusted diagnostic fields.
- Reconcile the Y03 acceptance text and B01 with ADR-047. The maintenance claim about backups and the W06 all-data reset requirement also need reconciliation. Normal Settings clears usage history, while the full well-being database reset is offered during storage recovery.

## M7.4 blocked-time wheel picker (2026-12-03)
Submitted for system engineer review on 2026-12-03 (report under "Milestone reports"). Scope is the Start and End fields of Add/Edit Blocked Time. The owner approved ADR-050 for Android only on 2026-12-06. ADR-051 records the follow-up iPhone UI fixes. M7.2 landscape navigation, Android backup and M7.3 remain separate.

### System engineer review (2026-12-06)

- Reviewed `58e0485`. `npm run check` passed all 693 tests in 37 suites. Expo Doctor passed all 20 checks. The source diff is confined to the editor, supporting UI logic and tests. The database, policy and enforcement source files are unchanged.
- Built the standalone APK offline in a separate output directory. It ran without Metro on an isolated Android 17 emulator. The picker applied 22:01, Android Back dismissed the End picker, and Settings listed the saved 22:01–07:00 period. The previous APK fingerprint was preserved. Review evidence is in `%TEMP%\GooDTube-m74-review-20261206-204627`.
- P2. When switching to the short dialog layout that wraps the card in a scroll view, both wheels remount using the original time. The dialog retains the latest selection separately. In the standalone APK, rotating a 290 dp phone viewport at 2× text reset the visible minute to 00. The accessibility value stayed at 02 and Done applied 22:02. The isolated component test also reproduced this mismatch. Keep the centered row, the accessibility value and the applied value in sync across the layout change.
- P2. A cancelled drag without an end-drag event leaves the wheel marked as dragging. Done remained pending after two seconds in the standalone APK with an injected touch cancellation and in the isolated component test. Clear the drag state on cancellation and settle from the current offset.
- ADR-050's interaction is technically acceptable. M7.4 approval awaits the two corrections, TalkBack wheel adjustment and iPhone I-26. The product owner owns explicit design and scope authorization.

### Owner decision and corrections (2026-12-06)

- **Owner decision.** The owner approved ADR-050 for Android only. The iOS approval waits for the iPhone check.
- **Owner iPhone findings.** Found in Expo Go on iOS 26:
  - The editor's back button read "(tabs)".
  - The native header overlapped the days row.
  - Every switch had a grey block below it, about twice the switch's height.
- **P2 layout remount, corrected.** `TimeWheelDialog` always renders its scroll view and enables it only in the short layout, so the wheels are no longer remounted.
  - Regression test: a resize to the short layout keeps both wheel instances and the accessibility value 02, and Done applies 07:02. It fails on `58e0485`.
- **P2 cancelled drag, corrected.** `onTouchCancel` clears both the touch and drag flags, and the wheel then settles from its current offset. React Native's `ReactScrollView.kt` sends the JavaScript touch cancellation before `onScrollBeginDrag`, so an ordinary drag stays a drag.
  - Regression test: a drag ended only by a touch cancellation now commits 05:00. It fails on `58e0485`.
  - A second test keeps the Android order (cancel, then begin drag) active until the drag ends.
- **iPhone fixes (ADR-051).**
  - The iOS switch no longer gets `ios_backgroundColor`, the off-track color or the thumb color.
  - The editor's back title is now "Settings".
  - The editor's scroll view uses automatic content-inset adjustment.
  - The Android switch colors are unchanged and covered by a test.
- **Checks.**
  - `npm run check` exits 0: lint (the three existing warnings in the enforcement test file), strict TypeScript, Prettier, and 698 tests in 37 suites.
  - `gradlew assembleRelease --offline` exits 0. The APK SHA-256 is `006287e4d7a2b3011bf9b9122cc88af6538ac01912a1708b6a3cf2c33a29a189`, and it is installed on `Pixel_10_Pro_XL`.
- **Android evidence (standalone build, no Metro).**
  - Settings and the editor look unchanged. The Android switches match the earlier screenshots.
  - At 2× text, minute 02 was selected in portrait and the device was rotated to landscape, the one-row scrolling layout. The visible minute was 02, the accessibility value was `Minute, 02`, and Done applied `End 07:02`.
  - Nothing was saved, and the emulator's rotation and font settings were restored.
  - A font-scale change recreates the activity and returns to Watch. This is existing Android behaviour.
- **Not run.**
  - Injected touch cancellation on the device (covered by unit tests).
  - TalkBack wheel adjustment.
  - iPhone I-26 and an iPhone re-check of the three UI fixes.

### System engineer correction review (2026-12-06)

- Reviewed `7a7d977` and `df8c53d`. `npm run check` passed 698 tests in 37 suites. Expo Doctor passed 20 of 20. The iOS JavaScript export succeeded. The Android APK matched the reported SHA-256 and launched without Metro on the separate `Medium_Phone_API_37.0` emulator.
- **P2 rotation finding closed.** At 2× text on a 290 dp-wide portrait viewport, rotating into the short landscape layout kept minute 02 centered and exposed as 02 in the accessibility hierarchy. Done applied End 07:02. The test kept the schedule in the editor draft. The regression test checks that the wheel instances survive both directions of the layout change.
- **P2 interrupted-drag finding remains open.** At normal text size, Done closed the dialog after an untouched wheel and after a normal drag release. It stayed open after an injected native touch cancellation and after opening and closing the Android notification shade mid-drag. Cancel still worked. React Native sends the first JavaScript cancellation when the scroll view takes over; its touch dispatcher suppresses subsequent touch events for that native gesture. Its Android scroll view emits end-drag on `ACTION_UP`. A native cancellation can therefore clear neither the drag flag through the app's callback nor the guard through an end-drag event. The added tests cover a cancellation delivered to JavaScript and a normal Android handoff, while the standalone replay covers the missing terminal event. Verify a recovery on the same APK flows, including ordinary dragging and flinging.
- **ADR-051 source review passed.** The editor supplies the native back title and uses UIKit's automatic scroll insets. The iOS switch receives only the blue on-track color, and the Android palette still passes its tests. The iPhone rendering and VoiceOver results remain open under I-26 and I-27. Android TalkBack wheel adjustment remains NOT RUN.
- Review evidence is in `%TEMP%\GooDTube-m74-corrections-20261206-213517`.

### Interrupted-drag correction (2026-12-06)

- **Cause, confirmed in the React Native source.** After a scroll view takes over a gesture, `JSTouchDispatcher.kt` forwards nothing more of that gesture to JavaScript: no moves, no extra pointers and no cancellation. `ReactScrollView.kt` emits end-drag only on `ACTION_UP`. A native cancellation therefore leaves `dragging` set with no event.
- **Fix in `TimeWheelDialog.tsx` (Android only).**
  - A JavaScript touch start always begins a new gesture, so pressing Done clears a drag or touch still marked on either wheel and settles it from its last offset, snapping if it is between rows.
  - A fling still waits for momentum to end, or for its 1-second fallback.
  - A new touch on a wheel clears that wheel's stale drag.
  - The handling of the JavaScript touch cancellation is the same as in `58e0485`. That cancellation arrives before the drag begins, so clearing the drag there never helped. iOS always reports the end of a drag and is unchanged.
- **Tests (Android platform).**
  - Done after a drag that ended without any event commits 05:00.
  - A tap on the same wheel after an interrupted drag settles it, and Done then commits at once.
  - Done during an Android fling waits for the momentum end.
  - The first two fail on `7a7d977`. The earlier test that delivered a cancellation to JavaScript after the drag began has been replaced, because Android does not do that.
- **Checks.** `npm run check` exits 0 with 700 tests in 37 suites. `gradlew assembleRelease --offline` exits 0. The APK SHA-256 is `25ccb6468d08878ca24f6a9d185e14938442cfba6ab4361c30fa7959a368116c`, and it is installed on `Pixel_10_Pro_XL` (standalone, no Metro).
- **Emulator results.** Each run used one Done tap unless noted. All runs stayed in the editor draft, and nothing was saved.
  - Injected `DOWN`, `MOVE` and `CANCEL` on the Hour wheel, then Done: committed 22:00.
  - Notification shade opened and closed during an injected drag, then the injected finger lifted (`UP`), then Done: committed 20:00.
  - Notification shade without lifting the injected finger: the first Done tap did nothing. That tap reached the app as a second pointer of the still-open injected gesture. React Native drops such pointers, and the tap's release ended the drag natively, so the wheel snapped to 21. The next Done tap committed 21:00. This comes from `input motionevent` leaving a pointer down, not from the picker. A real tap after the finger has lifted is a new gesture.
  - Ordinary slow drag: 07:02. Fling with Done tapped immediately: committed 07:11, where the wheel stopped.
- **Not run.** TalkBack wheel adjustment, and the iPhone checks I-26 and I-27.

### System engineer review of the interrupted-drag correction (2026-12-06)

- Reviewed `5f80317` and `001e921`. `npm run check` passed all 700 tests in 37 suites. Expo Doctor passed 20 of 20. Both new interruption tests failed against `7a7d977` in a separate checkout.
- Independently tested the standalone APK after matching its reported SHA-256. On the isolated Android 17 emulator, one Done tap closed the picker after a native cancellation and after a notification-shade replay with the injected finger released. A slow drag applied End 07:02 and a fling with immediate Done applied End 07:11. The prior APK stalled in the same native-cancellation replay. The shade replay with explicit release passed on both APKs. The run kept all changes in the editor draft. Evidence is in `%TEMP%\GooDTube-m74-final-review-20261206-215130`.
- The two Android P2 findings are closed and the Android implementation is conditionally approved. TalkBack wheel adjustment and iPhone I-26 and I-27 remain NOT RUN.
- Test coverage follow-up. The repeat-touch test also passes when the new-touch recovery is removed because Done can recover the same stale drag. Assert that the wheel settles before calling Done when tightening that test.

## Next Claude handoff (2026-12-06)

The owner requested hiding the YouTube **Open App** button beside the YouTube logo on iPhone video pages. Confirm the control on the owner's iPhone, then limit the cosmetic change to that control on approved YouTube watch pages on iOS. Preserve the logo, playback controls, Shorts filtering, Android and sign-in. Verify the result in Expo Go on an iPhone, including navigation between videos.

### iOS Open App button (2026-12-06, submitted for review)

- **Commit.** `08d666e` `fix(filtering): hide the website Open App button on iOS watch pages`. It is a separate commit, as requested. ADR-052 records the decision.
- **Control identified on the owner's iPhone.** iOS 18.7, Expo Go, signed in, English. The owner's screenshot showed the button between the logo and Search. A development diagnostic inspected the top bar. The button is a `ytm-button-renderer` in `.mobile-topbar-header-content` that wraps a link to `vnd.youtube://…` labelled "Open App". The website inserts it a few seconds after the page arrives. Signed in, the observed top bar holds Open App, Search and More options.
- **Change.** On iOS only, the page script's document-start stylesheet hides that button while `<html>` carries `data-goodtube-watch`. The script sets the marker on `/watch` routes at load, `pushState`, `replaceState` and `popstate`, and removes it elsewhere and on dispose. The selector uses no button text. The changes to the shared script add no Open App CSS or marker to Android. The Shorts rule version is unchanged.
- **Checks.** `npm run check` exited 0: lint, typecheck, Prettier, 710 tests in 38 suites (10 new in `tests/unit/filtering/openAppButton.test.ts`). The new tests failed when the selector or the watch marker was disabled (4 of 10 each). Expo Doctor and an Android build were not run, because no dependency or native code changed.
- **iPhone (owner, Expo Go, after reload): all PASS.** The button is gone on a video page and stays hidden after opening a suggested video and swiping back. Play, pause, seek and full screen work. Search and the ⋮ menu open. The logo leads Home, Home shows no Shorts, and the owner is still signed in. Recorded as I-28 in `docs/IOS-TEST-CHECKLIST.md`.
- **Not run.** Signed-out iPhone, live Japanese website, Android emulator and standalone native iOS.

### System engineer review of ADR-052 (2026-12-06)

- Approved `08d666e` for the owner-verified, signed-in English iPhone Expo Go scope of I-28. The rule hides the observed control on `/watch` and handles late insertion through CSS. On a different route or a sign-in host it has no effect. A markup change can make the selector stop matching. See `docs/MAINTENANCE.md` for rechecking.
- `npm run check` passed on an isolated snapshot of `2e7c52c` with 710 tests in 38 suites. No dependency, native or app configuration changes were present. Expo Doctor and new native builds were NOT RUN in this review.
- Independently compared `001e921` and `08d666e`. The Android injection strings differ because the shared script gained the optional watch marker logic and the Android config serializes `watch: null`. The checked-in Android test compares two ways of building the current script. Separate before-and-after fixtures matched on watch, Shorts and Google sign-in pages. An iOS fixture with a Japanese label verified that the selector uses structure instead of text.
- P2 local development cleanup. The working tree still appends an uncommitted diagnostic from `src/features/filtering/script/diagScript.ts` in `src/features/filtering/integration/useShortsGuard.ts`. It can forward page text, button labels and link path fragments to the development console. Both commits are free of the diagnostic. Remove only the temporary source and hook edits before the next development session. The review left both local files intact.

### Open App button on Android (owner decision, 2026-12-06, submitted for review)

- **Request.** After the review, the owner asked to remove the button on Android too. ADR-052 records the decision.
- **Control identified on the emulator.** Android 17, WebView 145, Expo Go (installed on the emulator for this check), signed out, English. The temporary diagnostic was restored for this check only and has been removed again (closes the P2 cleanup item). The structure is the same as on iPhone, and the link is `intent://m.youtube.com/watch…`. The standalone APK on the emulator was left untouched.
- **Change.** `openAppButton.ts` has one selector per scheme (`vnd.youtube:`, `intent:`). The platform option, `filterScriptFor` and `watch: null` are removed, so both platforms run the same script with the watch marker on. This also resolves the review note that the Android test compared two builds of the current script.
- **Checks.** `npm run check` exited 0: 714 tests in 38 suites. `openAppButton.test.ts` runs each case for both schemes, and 5 of its 14 tests failed with the `intent:` selector removed.
- **Emulator (Expo Go, signed out): PASS.** Hidden on a watch page, after opening a suggested video and after Back. Both videos played. The logo led Home, where no Shorts label was present. The filter reported healthy (`navigation=2`). Screenshots are kept only locally, outside the repository: they show third-party ads and titles.
- **Not run.** Signed-in Android, the standalone and development builds, and the iPhone after this change (its selector is unchanged).
- **Observation for the owner.** In Expo Go on the emulator, signed out, the website showed video ads (a pre-roll and a banner). ADR-020 stands: no ad filtering was added.

### System engineer review of the Android Open App extension (2026-12-06)

- Independently ran `npm run check` on an isolated snapshot of `e86ddfd`. All 714 tests passed across 38 suites. The selector finding below comes from a separate fixture.
- **P2. Selector exceeds ADR-052 scope.** `src/features/filtering/cosmetic/openAppButton.ts:21` matches any `intent:` link in the targeted top-bar renderer on `/watch`. An independent synthetic fixture put the observed YouTube button and an intent to another Android app in that renderer position. Both were hidden. The existing test at `tests/unit/filtering/openAppButton.test.ts:102` checks an HTTPS link and an app link outside the top bar. No unrelated hidden control was reported on the live site.
- Narrow the Android selector to the observed YouTube watch link. Use any stable YouTube-specific link fields confirmed in the markup. Add a regression fixture for an unrelated `intent:` link in the same top bar and assert that it remains visible. Keep both platform cases and the existing `/watch` scope. Build the standalone APK after the correction and verify signed-out playback, suggested-video navigation, Back, the logo and healthy Shorts filtering. Signed-in Android and the iPhone recheck of the shared script remain pending.
- Confirmed the temporary diagnostic is absent from the committed source and the working tree at review. The earlier local cleanup finding is closed. This change has no dependency, app configuration or native module changes. The installed standalone APK and the shared emulator were left alone during review.
- The reported ads are consistent with ADR-020 and ADR-021. An ad filter or toggle would require a separate owner request.

### Android Open App selector correction (2026-12-06, submitted for review)

- **Commit.** `67fc0a7` `fix(filtering): limit the Android Open App match to the YouTube watch link`. ADR-052 and `docs/MAINTENANCE.md` record the narrower match.
- **Change.** The Android selector matches only links starting with `intent://m.youtube.com/watch`, the observed YouTube watch link, instead of any `intent:` link. The diagnostic recorded only the link's scheme, host and first path segment, so the intent's package and fragment are not used. The iOS `vnd.youtube:` match and the `/watch` scope are unchanged.
- **Regression test.** For both platform cases, a top bar with the Open App button and two buttons for another app (`intent://example.com/watch…` and `intent:#Intent;package=…`) keeps both other-app buttons visible. With the earlier `intent:` selector, the new test fails in both cases (2 of 16).
- **Checks.** `npm run check` exited 0: 716 tests in 38 suites. `gradlew.bat assembleRelease --offline` exited 0 (57 s). APK SHA-256 `f6d4f369f930674c821dbbf58b915631fd85ee0162d4aede44490af6f0a2b5d1`. Its JavaScript bundle contains `intent://m.youtube.com/watch` and `data-goodtube-watch`, and contains neither the broad `"intent:"` selector nor the diagnostic. Installed with `adb install -r` on `Pixel_10_Pro_XL`, replacing the 21:45 build.
- **Standalone APK smoke test (signed out, English): PASS.** Home shows no Shorts tab. On an ordinary video, the Open App button is hidden and the logo, Search and ⋮ remain. The pre-roll ad played, then the video. The button stays hidden after opening a suggested video and after Back, and both videos played. The logo led Home with no Shorts or Open App label, and no Shorts filter cover appeared. Afterwards, the emulator was left on its launcher.
- **Not run.** Signed-in Android, and the iPhone recheck of the shared script (`bd39f98`, `67fc0a7`).

### System engineer review of the selector correction (2026-12-06)

- Closed the P2 finding and approved `67fc0a7` for signed-out Android. The selector uses the observed YouTube watch link prefix and leaves the unrelated intent links in the fixture visible. The intent package was outside the captured evidence. The iPhone selector and the exact `/watch` page scope are unchanged.
- `npm run check` independently passed on an isolated snapshot of `16bdaf9` with 716 tests in 38 suites. Reinstating the old selector in a second snapshot caused both new regression cases to fail. The standalone APK matched the recorded SHA-256. Its bundle contained both current link selectors and the watch marker. The previous general `intent:` selector and the diagnostic were absent.
- Installed the hash-matched APK on a separate read-only Android 17 emulator. It launched without a Metro tunnel. Both the first video and a suggested video played with Open App absent and the logo, Search and More options visible. Android Back returned to the first video. The logo led Home, where the Shorts tab and filter warning were absent. Evidence is in `%TEMP%\goodtube-adr052-runtime-d5466c3f79a94e54860b206da0c318d6`. Shut down the review emulator after the run.
- Signed-in Android and the post-change iPhone Expo Go recheck are still pending. For the iPhone recheck, reload the current bundle and open a regular video.

### Owner checks after the selector correction (2026-12-06)

- The owner reported PASS for signed-in Android, signed-in iPhone and signed-out iPhone. This covers the remaining checks from the review above. The implementation engineer did not observe these runs. The owner did not report the build, iOS version or website language, nor details beyond the pass result.
- The ADR-052 checks still open are a live Japanese website and a native iOS build. Native iOS stays NOT RUN while Apple Developer membership is unapproved.

## Launcher icon, standalone APK and unsigned iPhone IPA (2026-12-06 to 2026-12-07)

Owner-authorized: the supplied launcher icon, a standalone Android test APK and an unsigned iPhone IPA built on a GitHub-hosted macOS runner. EAS, Apple signing, device registration, App Store and TestFlight were out of scope. Splash screen and in-app design are unchanged.

### Commits
- `2cff323` `feat(branding): use the owner's GooDTube launcher icon` (ADR-053).
  - Files: `assets/images/icon.png`, `assets/images/android-icon-foreground.png`, `app.config.ts`.
  - The adaptive icon is the foreground on `#FDF9FA`, with no background image and no monochrome layer.
- `a16bb47` `ci(ios): add an unsigned iPhone IPA workflow for a scoped build branch` (ADR-054). File: `.github/workflows/ios-unsigned-ipa.yml`.
- Documentation: this section, README (isolated Android regeneration, apksigner checks, unsigned IPA), ADR-053 and ADR-054, risks, `docs/IOS-TEST-CHECKLIST.md` N-05 and `docs/MVP-ACCEPTANCE.md`.

### Icon
- **Source.** The owner's 1254 × 1254 opaque RGB artwork, with background `#FDF9FA`. The content bounding box is (101, 180)–(1159, 1091); the farthest content pixel is 681 px from the centre.
- **`icon.png`.** An opaque 1024 × 1024 Lanczos resample, with proportions and colours kept.
- **Android foreground.** A transparent background, with the art scaled to 0.4416. The farthest content pixel is at 31.8 dp of the 33 dp safe-circle radius.
- **Masks.** Circular and rounded-square previews were checked at 1×, 2× and 3× densities. The wordmark is legible from 2× up and was kept.
- **Generated resources.** The clean prebuild produced `ic_launcher.xml` with `@color/iconBackground` (`#FDF9FA`) and `@mipmap/ic_launcher_foreground`, and no monochrome layer.
- **On device.** On the emulator's home screen, the circular icon showed the emblem and a readable wordmark. Previews and a crop are kept outside Git in `C:\dev\GooDTube-builds\icon-*.png`.

### Checks
- `npm run check` exited 0: lint, typecheck, Prettier, 716 tests in 38 suites.
- `npm run doctor` exited 0: 20 of 20 checks.
- `npx expo config --type prebuild` resolved the icon paths, `com.placeholder.goodtube` and version 0.1.0.

### Android test APK (personal test build, ADR-044)
- **Build.** A clean clone of `a16bb47` in `C:\dev\gtb` (origin removed). Commands, in order:
  1. `npm ci` (1,335 packages).
  2. `npx expo prebuild --platform android --no-install` (fresh `android/`).
  3. `.\gradlew.bat assembleRelease`: BUILD SUCCESSFUL in 15 min 42 s, exit 0, CMake 4.1.2 per README.
- **Toolchain.** Node 26.12.1, npm 11.11.1, JDK 17.0.21.1 (Microsoft), build-tools 37.0.0.
- **APK.**
  - Package `com.placeholder.goodtube`, versionName 0.1.0, versionCode 1, targetSdk 36.
  - ABIs arm64-v8a, armeabi-v7a, x86 and x86_64; 96,095,668 bytes.
- **Signature.** `apksigner verify` reports Verifies, v2 scheme. The signer is `CN=Android Debug` (the template debug key), certificate SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. `aapt2 dump badging` lists no `application-debuggable`, and on the device `pkgFlags` has no `DEBUGGABLE`.
- **Copy outside Git.** `C:\dev\GooDTube-builds\GooDTube-0.1.0-a16bb47-TEST-debugkey.apk`, SHA-256 `f2d33ad791cff8a907864dbeb8981db1751f36f39b6b8ac4ebabafb21c29c7a3`.
- **Emulator (isolated).** `Medium_Phone_API_37.0`, run as a read-only, cold-booted second instance (`-read-only -no-snapshot`). The emulator image is Android 17 with WebView 145.0.7632.218. GooDTube was not installed beforehand. The run was signed out. The emulator was shut down afterwards, discarding its session. The owner's `Pixel_10_Pro_XL` and its installation were not touched.
  - **Launch without Metro: PASS.** No `adb reverse` was set. The app opened to Watch with the three tabs, and the website's bottom bar showed Home and You only (no Shorts).
  - **Launcher icon: PASS.** The home screen showed the new circular icon labelled GooDTube.
  - **Playback: PASS.** A public Blender Foundation film played from search. The player region changed between frames 8 s apart, and an AAudio player of uid 10235 (`com.placeholder.goodtube`) was in `state:started`.
  - **Shorts filtering: PASS (visual).**
    - The search "funny cat shorts" showed only regular videos (16:51 to 1:01:48) before and after scrolling.
    - `goodtube:///shorts/aqz-KE-bpKQ` led to the ordinary Watch home page, with no Shorts shelf or tab.
    - The release build has no WebView debugging, so filter-state counters were not read.
  - **Blocked time: PASS.**
    - Saved Mon–Fri and Sun 22:00–07:00 at 23:40 JST.
    - Watch then showed "Watch is blocked", "available again" tomorrow at 07:00, with 0 WebViews and no started media player.
    - After `am force-stop` and a relaunch, the block persisted with 0 WebViews.
  - **Not run.** Signed-in Android, Japanese website, physical Android phone, TalkBack and landscape.
- **Observation.** The signed-out home feed showed a sponsored card. This is consistent with ADR-020; no ad filtering was added.

### iPhone IPA (GitHub Actions)
- **Destination.** The owner chose the existing **public** repository `PandaDev0069/GooDTubeV2`. Only `a16bb47` was pushed, to the new branch `build/ios-unsigned-ipa`. GitHub's `master` stays at `c085aaa`, and the `ci` workflow did not run (push to master/main and pull requests only). Standard runners are free for public repositories, so no included minutes were used.
- **`gh`.** GitHub CLI 2.106.1 was installed with winget but not signed in, at the owner's choice. The run was followed through the public REST API, and the owner downloaded the artifact in the browser.
- **Run.** <https://github.com/PandaDev0069/GooDTubeV2/actions/runs/47661348458>: success, source commit `a16bb478d07baccf8ba31020ecac5625ebfd1b48`. It ran on `macos-26` with Xcode 26.6 (17F113), from 14:31:27Z to 14:48:18Z (16 min 51 s); the Release `xcodebuild` took 13 min 28 s.
- **Artifact.** `GooDTube-ios-unsigned` (id 15992259790), 12,682,861 bytes, digest `sha256:97e7b7b3befed78aa752bdb203325ba1f6e1461446d90bffbf3a7934aaed80a5`, expires 2026-12-13. The downloaded zip matches the digest.
- **IPA.** `C:\dev\GooDTube-builds\ios-a16bb47\GooDTube-ios-unsigned.ipa`, SHA-256 `d071376ffeaa6fdbdf3be8ae0bf01661742dcc1733c3d89664bd260161d7a957`. It matches the run's `.sha256` file and `verify-report.txt`.
- **Workflow checks (all PASS).**
  - Executable: arm64, build platform IOS, `DTPlatformName` iphoneos, MinimumOSVersion 16.4.
  - Identity: `CFBundleIdentifier` `com.placeholder.goodtube`; version 0.1.0 (build 1); display name GooDTube.
  - Icon: `AppIcon` in `Assets.car` (2 renditions), from an opaque 1024 × 1024 source. The generated PNG is re-encoded by prebuild, so its hash differs from `assets/images/icon.png`.
  - Bundle: `main.jsbundle` embedded (2,916,579 bytes, Hermes bytecode).
  - Code signature: none.
- **Local re-check of the IPA.** Done with Python's zip and plist modules, without unpacking the app.
  - A single `Payload/GooDTube.app`; `UIRequiredDeviceCapabilities` arm64; `CFBundleIconName` AppIcon; no `UIBackgroundModes`.
  - The Mach-O is arm64 (`0x100000c`) with `LC_BUILD_VERSION` platform 2 (iOS, not the simulator).
  - `main.jsbundle` starts with the Hermes magic; `Assets.car` is present; no `embedded.mobileprovision` and no `_CodeSignature`.
- **Device (owner-reported, 2026-12-07).** The owner signed and sideloaded the IPA and reports that it works on their iPhone. The implementation engineer did not observe the run. The owner did not report the iOS version, the signing tool, whether it ran signed in, or which checklist items were covered. Record N-05 and the N-items with their individual results when run.

### Open after this work
- **P1.** Android Auto Backup: the APK manifest has `allowBackup=true`.
- **M7.2.** The landscape navigation correction.
- **Verification still to run.** The signed-in Android re-run; the iOS checklist items, N-05 included.
- **Owner decisions.** The final identifier and signing key need the owner's approval before final signing. A different key cannot update an installation with the same package ID, and a different package ID starts with separate app data.
- **Review.** System engineer review of `2cff323`, `a16bb47` and the MVP decision.
- **Build branch.** `build/ios-unsigned-ipa` remains on GitHub. Delete it only with the owner's approval.
- **Clean-up (2026-12-07).** The isolated build clone `C:\dev\gtb` and its build log were deleted at the owner's request.

## Release v1.0.0 (2026-12-07)

The owner asked for an official 1.0.0 release of the MVP. It has download links and installation instructions in the README and the MIT license, and reuses the existing IPA (ADR-055).

### Changes
- `LICENSE`: MIT, with the copyright holder named as in the repository's commits.
- `README.md`: a user-facing introduction, a non-affiliation notice, a download table with release links and SHA-256, and installation steps for Android and iPhone. It also covers expectations for 1.0.0 and the license. The development handoff follows as before.
- `CHANGELOG.md`: `[Unreleased]` becomes `[1.0.0] — 2026-12-07`.
- `docs/05-decisions-and-risks.md`: ADR-055, the distribution risk updated, and a risk added for a public release signed with a public key.

### Assets
The assets are kept outside Git in `C:\dev\GooDTube-builds\release-v1.0.0\`, together with `release-notes.md`:

| Asset | Source | SHA-256 |
|---|---|---|
| `GooDTube-1.0.0-android.apk` | `GooDTube-0.1.0-a16bb47-TEST-debugkey.apk` | `f2d33ad791cff8a907864dbeb8981db1751f36f39b6b8ac4ebabafb21c29c7a3` |
| `GooDTube-1.0.0-ios-unsigned.ipa` | `ios-a16bb47/GooDTube-ios-unsigned.ipa` (run `47661348458`) | `d071376ffeaa6fdbdf3be8ae0bf01661742dcc1733c3d89664bd260161d7a957` |
| `SHA256SUMS.txt` | the two lines above | — |

### Version and tag
- Inside both apps the version reads 0.1.0 (build 1), because no new build was made.
- The tag `v1.0.0` points to the commit that adds this section. Between `a16bb47` and the tag, only documentation and `LICENSE` change, so the app source at the tag is the source of the binaries.

### Pre-push review
- The 48 local commits not yet on GitHub were scanned for tokens, private keys, signing passwords, YouTube session cookie names and personal email addresses: none were found.
- The 52 screenshots in `docs/evidence/m7` that become public for the first time were reviewed. They show only native GooDTube screens, with no website content, account names or video titles.
- The only author identity in the history is the one already public on GitHub.

### Publication (2026-12-07)
- **Pushed.** `master` was fast-forwarded on GitHub from `c085aaa` to `6d69910`, and the annotated tag `v1.0.0` points to `6d69910`. The `ci` workflow passed on `6d69910`: <https://github.com/PandaDev0069/GooDTubeV2/actions/runs/47665408476>.
- **Release.** Created with `gh release create v1.0.0 --verify-tag --latest`, after the owner signed in to `gh` as `PandaDev0069`: <https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.0>. It is published (not a draft or a prerelease) at 2026-12-06T15:14:23Z.
- **Assets.** GitHub's digests for the APK and the IPA equal the SHA-256 values above.
- **Anonymous check.** All three README download links returned HTTP 200 without signing in, and `sha256sum -c SHA256SUMS.txt` reported OK for both files.

### Still open
P1 Android Auto Backup, M7.2 landscape navigation, the signed-in Android re-run, the iOS checklist and the final identifier and private signing key remain open.

### System engineer release review (2026-12-07)

- Verified anonymously that `v1.0.0` is the latest public release. Downloaded all three assets and verified both binary hashes against `SHA256SUMS.txt` and GitHub's asset digests. The annotated tag resolves to `6d69910`. Its application source matches `a16bb47`, the successful iOS build's source. GitHub CI passed on the tag and `npm run check` independently passed 716 tests across 38 suites on an isolated tag snapshot.
- Inspected the published binaries. Both declare `com.placeholder.goodtube`, version 0.1.0, build 1. The APK is non-debuggable, with minSdk 24. The unsigned IPA contains an arm64 iPhone executable targeting iOS 16.4 or later, compiled app icon assets and an embedded Hermes bundle. The iPhone launch remains owner-reported. Individual native checklist results remain pending.
- Installed the downloaded APK on a separate read-only Android 17 emulator. It opened Watch without Metro, showed the supplied GooDTube launcher icon and had no Shorts tab on the signed-out Home page. Ordinary landscape Watch still hides the native tabs, including Usage and Settings. The review emulator was shut down. Evidence is under `%TEMP%\goodtube-v100-review-9ad1f876ed1f477685ab337793309384`.
- **P1 public Android signing.** The APK validates and its signer matches the shared Android debug certificate. This is suitable as a test build only. Recommend taking the test APK out of normal public distribution until the owner approves a permanent identifier and an owner-controlled private key. A new identifier can coexist with the previous test installation and starts with a separate data store.
- **P1 Android Auto Backup remains open.** The published APK declares `allowBackup=true` with no custom backup exclusions in its manifest. Corrected the local README's privacy claim and Play Protect instructions, and prepared matching release notes for owner review. Public release metadata and assets are unchanged.

### Owner decisions after the release review (2026-12-07)
- **Corrections.** Publish the review's corrections: `d3b030f` on `master`, and release notes based on the reviewer's draft. `docs/KNOWN-LIMITATIONS.md` was aligned with them ("GitHub releases only", and the key change versus the identifier change).
- **APK withdrawn.** The APK is removed from v1.0.0 until it is re-signed (ADR-055 amendment). The IPA stays.
  - The README replaces the Android download with an Android section. It gives the withdrawn APK's SHA-256 for anyone who installed it, and says what a later re-signed build means for them.
  - `SHA256SUMS.txt` on the release is replaced with an IPA-only version. The release notes are in `C:\dev\GooDTube-builds\release-v1.0.0\release-notes-r2.md`.
- **Unaffected.** The owner's own installed copies are not affected.
- **Independently verified.** Without signing in, the old APK link returned HTTP 404. The IPA downloaded and matched both the updated IPA-only checksum file and the original SHA-256. GitHub CI passed on `3fdc173`.
- **Next.** Android returns after the owner approves a permanent identifier and a private keystore. Raise the version in `app.config.ts` for that build, so that the embedded version matches its tag.

## Android 1.0.1 preparation: identifier, version and private-key signing (2026-12-07)

The system engineer recommended:
- the identifier `io.github.pandadev0069.goodtube`;
- an owner-controlled private keystore;
- v1.0.1 with embedded version 1.0.1, build 2;
- fixing Auto Backup first.

**Owner decisions.** The owner approved the identifier for Android and iOS. They chose signing and version only: the P1 Auto Backup fix is not part of 1.0.1, against the system engineer's recommendation (ADR-056). The withdrawal verification and the corrected identifier wording are committed as `4ae5acc`.

### Commits (local, not pushed)
- `c11696a` `feat(android)`: `app.config.ts` gets `APP_ID = 'io.github.pandadev0069.goodtube'` for the Android package and the iOS bundle ID, version 1.0.1, `versionCode` 2 and `buildNumber` "2". `package.json` and `package-lock.json` move to 1.0.1. The commit adds the config plugin `plugins/withReleaseSigning.js` (CommonJS, because Expo transpiles only `app.config.ts`) with `withReleaseSigning.d.ts` and 8 unit tests in `tests/unit/release/`. The iOS workflow now expects the new identifier and version 1.0.1.
- `98c96d2` `fix(android)`: the first guard hooked `validateSigningRelease`. A clean prebuild showed that this task does not exist when the release config has no store file: the Android Gradle Plugin then treats release as unsigned, so the guard would never have run and an unsigned APK would have been built. The guard now checks the task graph and fails when `packageRelease`, `packageReleaseBundle` or `packageReleaseUniversalApk` is scheduled and an upload-key property is missing. The tests assert that the guard no longer depends on `validateSigningRelease`.
- `1ee9c50` `style`: Prettier formatting. `98c96d2` had been committed before its format check finished (`npm run check` exit 1, formatting only).
- The README release-signing section, ADR-056 and this section follow in the next documentation commit.

### Checks
- `npm run check` exited 0: 724 tests in 39 suites, 8 of them new.
- `npm run doctor` exited 0: 20 of 20 checks.
- `npx expo config --type prebuild` resolves version 1.0.1, the new identifier on both platforms, build 2 and the plugin.

### Isolated verification (clean clone, `C:\dev\gtb`)
- **Prebuild.** `npm ci`, then `npx expo prebuild --platform android --clean` at `98c96d2`. The generated `app/build.gradle` has `applicationId 'io.github.pandadev0069.goodtube'`, `versionCode 2` and `versionName "1.0.1"`. Debug keeps `signingConfigs.debug`; release uses `signingConfigs.release`, which reads the four `GOODTUBE_UPLOAD_*` properties. No source or generated file references `com.placeholder.goodtube`.
- **Without the key properties.** `gradlew assembleRelease --dry-run` failed after 15 s with "GooDTube release signing: set GOODTUBE_UPLOAD_STORE_FILE, …" (exit 1). `gradlew assembleDebug --dry-run` succeeded.
- **With a throwaway test key.** The key was created in the session scratchpad (`CN=GooDTube throwaway signing test, O=Not for release`, valid 2 days) and passed through `ORG_GRADLE_PROJECT_*` environment variables, so nothing was written to any `gradle.properties`. `gradlew assembleRelease` reported BUILD SUCCESSFUL in 13 min 21 s.
  - `apksigner` reports Verifies, v2 scheme, with the throwaway certificate as the only signer (SHA-256 `14363fc1c64294dbcb7dcc1a14fa422370702af4b1bb679952e75d08e625c964`), not `CN=Android Debug`.
  - `aapt2` shows `io.github.pandadev0069.goodtube`, versionCode 2, versionName 1.0.1 and minSdk 24, with no `application-debuggable`.
  - The key was deleted afterwards. This APK is not a release artifact.

### Owner-key build (isolated clone at `ad81bb3`, same build inputs as `98c96d2`)
- The owner created the upload key outside the repository and set the four properties in their user `gradle.properties`. No key material, password or property value was read into the session or written to the repository.
- **First attempt.** `gradlew assembleRelease` failed with "keystore password was incorrect". The cause was trailing whitespace after the store password in `gradle.properties`, because `.properties` values keep trailing spaces. It was diagnosed by comparing lengths only, without printing the value. The owner removed the space.
- **Rebuild.** `gradlew assembleRelease`: BUILD SUCCESSFUL in 23 s (incremental). The output was copied outside Git to `C:\dev\GooDTube-builds\release-v1.0.1\GooDTube-1.0.1-android.apk`: 96,095,736 bytes, SHA-256 `a6b85ca3479024bc8be20e0c6fccf625d02476f9c6a09fa22ff33ad54e2bf758`.
- **`apksigner verify`.** Verifies, v2 scheme, 1 signer. Certificate SHA-256 is `20e4314ae860f515348c4adc41f7d6970e1831abefe822f02aee9cd73cbdafad`; it is the owner's certificate, not `CN=Android Debug`. The owner confirmed it against their own `keytool -list -v` (alias `goodtube`, RSA 4096, valid until 2054-04-24).
- **`aapt2`.** `io.github.pandadev0069.goodtube`, versionCode 2, versionName 1.0.1, minSdk 24, targetSdk 36, no `application-debuggable`. `allowBackup` is still true, as expected, because Auto Backup was not fixed in this release.

### Emulator smoke test (2026-12-07, 11:19–11:25 JST, Monday)
Run on `Medium_Phone_API_37.0`, port 5556, `-read-only -no-snapshot`, with no GooDTube installed beforehand, no Metro and no `adb reverse`.

| Check | Result | Evidence |
|---|---|---|
| Install, no debug flag | PASS | `adb install` succeeded; `pkgFlags` has no DEBUGGABLE |
| Launch without Metro, no Shorts tab on Home | PASS | screenshot |
| Launcher icon | PASS | home-screen entry with the owner's icon |
| Playback | PASS | Blender's "Big Buck Bunny 60fps": app uid 1 started player in both checks; the player region changed between frames 8 s apart |
| Shorts: "funny cat shorts" search | PASS | no Shorts shelf in the results, before or after scrolling |
| Shorts: deep link `goodtube:///shorts/aqz-KE-bpKQ` | PASS | `am start` Status ok; it landed on Home, with no Shorts player |
| Well-being enforcement (daily limit 1 min, 2 min used) | PASS | Watch tab showed "Watch is blocked — The daily limit is reached", available again at 00:00; 0 started players; 0 `android.webkit.WebView` nodes |
| Cold restart (force-stop, relaunch) | PASS | still blocked; 0 WebView nodes; 0 started players |

A blocked time was not run: the daily-limit gate was the quicker check, and blocked times use the same gate. The emulator was shut down afterwards (`emu kill`). The screenshots are in the session scratchpad and are not committed.

### Not run
- An iOS build with the new bundle ID.
- A signed-in check on Android, and Auto Backup (open P1).
- Publishing.

### Release v1.0.1 (owner approval, 2026-12-07)
- The owner confirmed the fingerprint and asked to publish v1.0.1 without a new IPA, because the app itself did not change. The v1.0.0 IPA stays the iPhone download.
- The release carries `GooDTube-1.0.1-android.apk` and `SHA256SUMS.txt`. Its notes state that the P1 Auto Backup finding is open.
- The owner was told that the certificate's name fields are readable by anyone from the APK. They published with this key.
- The temporary build clone `C:\dev\gtb` was removed at the owner's request.
- **IPA attached (owner request, after the system engineer's review).** The unchanged v1.0.0 IPA was added to v1.0.1 under its original name `GooDTube-1.0.0-ios-unsigned.ipa`, because it still carries version 0.1.0 and `com.placeholder.goodtube`. `SHA256SUMS.txt` was replaced with one listing both files, and the release notes were updated. The anonymously downloaded IPA matched `d071376f…a957` and the GitHub asset digest. The README now links the iPhone download from v1.0.1.

### Next
- Open: P1 Auto Backup, landscape navigation (M7.2), a signed-in Android check, and the iOS checklist N-items.
- The next IPA build will carry `io.github.pandadev0069.goodtube` and 1.0.1 or later; the workflow already expects them.
- Keep the upload keystore and its password backed up outside this PC.

### System engineer review of v1.0.1 (2026-12-07)

- **Source and checks.** The public `master` and `v1.0.1` resolved to `394bc7c`. Local `npm run check` passed lint, strict TypeScript, formatting and 724 tests in 39 suites. [GitHub CI passed for the same commit](https://github.com/PandaDev0069/GooDTubeV2/actions/runs/47736678909/job/146358228295).
- **Android release signing closed for v1.0.1.** The anonymously downloaded APK's SHA-256 matched the published checksum file and GitHub asset digest. `apksigner` verified the APK v2 signature with one signer whose SHA-256 matched the owner-confirmed fingerprint above. `aapt2` confirmed the package `io.github.pandadev0069.goodtube`, version 1.0.1, build 2, minSdk 24, targetSdk 36 and a non-debuggable release. [Published v1.0.1](https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.1)
- **iPhone distribution.** v1.0.1 contains the APK and checksum file as release assets. The v1.0.0 IPA downloaded anonymously and matched its published checksum and GitHub asset digest. The withdrawn Android APK URL still returns HTTP 404. [Published v1.0.0](https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.0)
- **P1 Android Auto Backup remains open.** The downloaded APK declares `android:allowBackup="true"` and has neither `fullBackupContent` nor `dataExtractionRules`. This confirms backup eligibility. No upload or restore was tested. When authorized, verify the packaged backup policy on older Android versions and the applicable cloud and device-transfer paths on newer versions. Verify that an in-place update from 1.0.1 preserves existing on-device settings and history. [Android Auto Backup documentation](https://developer.android.com/identity/data/autobackup)
- **Runtime coverage.** This review verified release artifacts and source checks. The programmer's signed-out emulator run above remains the Android runtime evidence for v1.0.1. M7.2, the signed-in Android re-run and the outstanding iPhone checklist items remain open.

## Environment
Recorded 2026-12-02 by implementation engineer. No credentials or account identifiers.

| Item | Value | Source |
|---|---|---|
| OS | Windows 11 Home 10.0.26200, x64; PowerShell 7.7.0; i9-12900H, 32 GB RAM, Windows hypervisor present (emulator acceleration) | local inspection |
| Node / npm | Node v26.12.1 (Active LTS) / npm 11.11.1; `.node-version` pins 26.12.1; `engines.node >=22.13.0` | `node -v`, `npm -v` |
| Package manager | npm with `package-lock.json` | — |
| Git | 2.56.1.windows.1 | `git --version` |
| Expo SDK | 58 (`expo@58.1.1` since M5.0, 2026-12-03; was 58.1.0), latest stable per docs.expo.dev/versions/latest | official docs, `npx expo install` |
| React Native / React | 0.88.1 / 19.3.0 (react-dom pinned 19.3.0) | SDK 58 table |
| Reanimated / Worklets / Gesture Handler | 4.7.1 / 0.13.0 / 3.3.0 (SDK-pinned; required transitively by expo-router and expo-modules-core) | `npx expo install` |
| TypeScript | 6.0.3, `strict` + `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch` | — |
| Expo Router | 58.0.34 since M5.0 (was 58.0.33; routes under `src/app/`) | `npx expo install` |
| Test | jest 30.5.2, jest-expo 58.0.16, @testing-library/react-native 14.1.1 (SDK 58 requires Jest 30) | docs.expo.dev/develop/unit-testing |
| Lint/format | eslint 9.39.5 flat config + eslint-config-expo 58.0.4 + eslint-config-prettier 10.1.9; prettier 3.10.1 | docs.expo.dev/guides/using-eslint |
| Dev client | expo-dev-client 58.0.22 | — |
| Storage / state (M4) | expo-sqlite 58.0.18 (`npx expo install`), zustand 5.1.0; dev: @types/node 26.6.11 (for `node:sqlite` in tests) | `package-lock.json` |
| Local native module (M4) | `modules/site-data` (Android), depends on `androidx.webkit:webkit:1.14.0`, the version react-native-webview resolves | `modules/site-data/android/build.gradle` |
| Local native module (M5) | `modules/webview-guard` (Android), no extra dependencies | `modules/webview-guard/android/build.gradle` |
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
- Deferred to M6 (approved 2026-12-02): the Android popup WebView leak (earlier only if it causes security or stability problems), signed-in Japanese testing and direct Shorts URL testing on iOS.
- Y04 clear site data (M4): implemented on Android dev builds through AndroidX `deleteBrowsingData` (ADR-024, provisionally accepted). Verified on a real signed-in session on 2026-12-03 (M5 report). Not available on iOS or in Expo Go; the app says so and points to signing out on the website.
- iPhone testing (owner, 2026-12-03): the M4 and M5 iPhone checks are deferred until MVP development is complete. iOS results stay NOT RUN until then.
- Expo Doctor (2026-12-03, after M5): 20/20. expo 58.1.1 and expo-router 58.0.34 installed in M5.0 (`8f3d5a0`).
- Website Google login: works in the Android System WebView (emulator, dev build; M1.4). Also works on the physical iPhone in Expo Go (owner-reported, preliminary; M1.6). Not verified in an iOS native build (no Apple Developer membership).
- Ad filtering: not built (owner decision ADR-020, accepted by the system engineer 2026-12-02). YouTube's help text says blocking its ads violates its Terms.
- iOS: no native/dev-client build path without paid Apple Developer membership (system engineer: do not purchase yet). iOS verification is limited to Expo Go, which is preliminary only and cannot validate native-build behavior. `react-native-webview` is included in Expo Go, so M1 website smoke tests can be attempted there and must be labeled preliminary.
- App identifier `com.placeholder.goodtube` (iOS/Android) is a placeholder; owner must choose the final ID before any signing. Owner, 2026-12-03: keep the placeholder and the template debug key for the standalone test build for now; decide before final signing (ADR-044).
- Commit `61c322c` (a Codex fix) also added `docs/MAINTENANCE.md`, `docs/CODEX-QA-REPORT.md` and `docs/CODEX-TEST-REPORT.md` by mistake. Their content was checked (no personal data); the owner chose to keep the history unchanged (2026-12-03).
- No LICENSE (system engineer: do not add yet).
- Proposed defaults in requirements/ADRs await product owner changes if needed.

## System engineer M7.0 approval and M7.1/M7.2 authorization (2026-12-03)
M7.0 approved. Authorized, superseding all earlier navigation proposals:
- **M7.1 design system:**
  - Centralize colors, typography, spacing, radii and component styles.
  - Keep the blue accent, system light and dark, and system fonts.
  - Standardize switch colors and build reusable components.
  - `@expo/vector-icons` and the font packages it needs are approved, subject to SDK compatibility. Use Ionicons outline, only where icons help.
- **M7.2 navigation:**
  - Remove the native Back / Home / Reload toolbar completely; do not merge its buttons into another bar.
  - Exactly three tabs, each with an icon and a small label: Watch (`play-circle-outline`), Usage (`bar-chart-outline`) and Settings (`settings-outline`).
  - No overflow menu, floating buttons or extra top bar. YouTube's interface is not modified.
  - Keep Android hardware back, iOS gestures and the internal recovery functions.
  - Bar size: 56–60 dp plus insets, 22–24 dp icons, 48 dp targets.
  - Bar style: accent for active, neutral for inactive, equal widths, minimal separator, no heavy shadow or animation.
- **Landscape and full screen:**
  - Hide the bar in full screen and keep immersive landscape Watch, while Usage and Settings stay navigable.
  - Fix mismatched white safe areas where possible without modifying the website.
  - Investigate the dark-mode white loading flash.
- **Unchanged:**
  - YouTube's appearance, Shorts filtering and ad behavior.
  - Authentication and session persistence, and the WebView lifecycle.
  - Usage tracking, enforcement, the database schema and the policy logic.
  - "Try again" is kept.
- **Not yet in scope:** redesigning Usage, Settings, the schedule editor, the blocked screens or branding.
- **Testing:**
  - The three tabs, hardware back and iOS gestures, and the YouTube logo.
  - Login persistence and Shorts protection.
  - Limits and schedules, and full screen and landscape.
  - Light and dark, larger fonts, and no unnecessary WebView remounting.
  - Reclaimed space, before and after screenshots, all automated checks and Expo Doctor.
- **Delivery:** update STATUS, the architecture and the ADRs, commit verified changes separately, and stop after M7.2 with screenshots and a report.

## System engineer M6 approval and M7.0 authorization (2026-12-03)
M6 implementation approved with documented acceptance limitations. Decisions:
- ADR-032 to ADR-041 accepted on the documented evidence.
- The 30-second gap threshold is retained (ADR-042).
- The Android app-switcher limitation is accepted for the MVP (ADR-043).
- Temporary test signing and the placeholder identifier stay until the owner decides otherwise (ADR-044).
- Advertisement filtering stays out of scope.
- All pending Android and iOS acceptance tests are preserved.

M7.0 authorized: UI audit and design preparation for M7 (native UI and UX refinement). No application UI change. Deliverables:
- screenshots of Watch, the browser toolbar and bottom navigation, Usage with real usage, Settings, the blocked-time editor, the daily-limit and schedule blocked screens, loading and error screens, light and dark, landscape and full screen, with no account details;
- an inventory of reusable components, theme and colors, typography and spacing, icon dependencies and navigation;
- visual inconsistencies and usability problems.

M7 design constraints are recorded in `docs/05-decisions-and-risks.md`. Stop after M7.0; the system engineer and the owner finalize the design before implementation.

## System engineer M5 conditional approval and M6 authorization (2026-12-03)
M5 conditionally approved: the Android runtime evidence is accepted; the M4 and M5 iPhone checks stay pending by owner decision. Approved decisions:
- ADR-028 to ADR-031 provisionally accepted.
- The Android `webview-guard` module is kept.
- Five-second usage checkpoints and clock-change detection are kept.
- Returning from the background reopens the last allowed page.
- Ad filtering stays out of scope.
- The signed-in Android website-data reset verification is accepted.
- No Apple Developer membership without owner approval.

M6 authorized (final stabilization, verification and MVP acceptance):
- **M6.1 Outstanding defects:** the Android temporary popup WebView leak; repeated external-link navigation after Cancel; storage initialization that never completes (bounded timeout, clear error screen with Try again, no competing connections or initialization operations on retry, access blocked during the failure); unexpected autoplay after the background; the development-only lifecycle defects. No unnecessary third-party patches; any required patch must be reproducible, version-controlled and documented.
- **M6.2 Usage accounting audit:** monotonic and wall clock separation, checkpoint idempotency, concurrent storage operations, rapid lifecycle transitions, manual clock and time-zone changes, midnight, long JavaScript stalls, process termination, reset during a session. The 5 s loss bound applies only under normal checkpoint operation. Investigate the rule that discards gaps over 30 s (it can undercount legitimate foreground use). Never invent usage for an unknown interval. Measure and document the remaining limitations.
- **M6.3 Enforcement and security audit:** Watch entry points, deep links and unknown routes, back navigation, popups, the Android navigation decision timeout (no unauthorized top-level page may stay accessible after a failed decision), external URL validation, sign-in page isolation, untrusted WebView messages, background playback, full screen termination, Shorts failure recovery. The Android guard must not affect unrelated views or needlessly interrupt sign-in. Test foreground interruptions, screen lock, notification shade, app switching and rapid resume. Do not rely solely on OS suspension as proof that iOS audio stops.
- **M6.4 Complete Android regression:** the full matrix in `04-testing.md` plus the deferred cases (signed-in Japanese, network loss during playback, manual clock and time-zone changes, repeated blocked-period boundaries, overlapping restrictions, signed in and out, login persistence, website-data clearing, Shorts on all supported surfaces, repeated background and foreground, long browsing and resource use). Synthetic fixtures where the live site cannot reproduce a failure; record simulated vs runtime; restore temporary settings.
- **M6.5 UI and usability review:** spacing and typography, light and dark, portrait and landscape, safe areas, accessibility labels, touch targets, long text and large fonts, empty/loading/blocked/error states, validation and confirmations. No unnecessary redesign.
- **M6.6 Standalone Android build** for personal installation: runs without Metro, production bundle, SQLite, native modules, website login, Shorts filtering, tracking and enforcement, release logging and debugging restrictions. Owner approves the final app identifier before final signing. No store publication; no signing keys or credentials in Git; document build and installation.
- **M6.7 Combined iPhone checklist** (M1–M6) with instructions and expected outcomes: login and persistence, Shorts, settings and database persistence, daily limit, schedules, usage statistics, full screen enforcement, background audio, screen lock, automatic unlocking, restart recovery, direct Shorts URL rejection, unsupported website-data clearing. Expo Go is preliminary; native iOS acceptance stays separate. If the owner is unavailable, iOS is NOT RUN.
- **M6.8 Final documentation and acceptance:** update README, CLAUDE.md, requirements, architecture, plan, testing, decisions and STATUS; create `docs/MVP-ACCEPTANCE.md`, `docs/KNOWN-LIMITATIONS.md`, `docs/MAINTENANCE.md` (including Shorts filter maintenance), `docs/IOS-TEST-CHECKLIST.md` and `CHANGELOG.md`. Run all checks, Expo Doctor and runtime tests; commit each verified correction separately; submit the final report. The cross-platform MVP is not fully accepted while mandatory iOS tests are outstanding. No post-MVP feature development.

## System engineer M4 conditional approval and M5 authorization (2026-12-03)
M4 conditionally approved: the Android implementation evidence is accepted; the owner-assisted iPhone check is still pending and is not marked passed. Approved decisions:
- ADR-022 to ADR-027 provisionally accepted.
- The Android website-data module is kept; clearing stays explicitly unavailable on iOS and in Expo Go.
- Clearing a real signed-in Android session must be verified before M6 acceptance.
- The M4 iPhone checks are completed when the owner is available.

M5 authorized:
- **M5.0** Upgrade expo and expo-router to the SDK patch versions with Expo's install command; rebuild Android, run regression and Expo Doctor; commit separately; no unrelated upgrades.
- **M5.1 Usage tracker**, central and independent of UI. Counts foreground Watch time (browsing, searching, full screen); excludes background, screen lock, Usage and Settings, blocked periods, database initialization and error screens. Monotonic clock for elapsed time, wall clock for calendar boundaries; no "one callback = one second". Checkpoints about every 5 s, flushed on lifecycle changes, on leaving Watch and on policy changes, through the idempotent session repository with no duplicate sessions, accounting or overlapping intervals. Never count unknown time after process termination; document the maximum loss.
- **M5.2 Access coordinator**, single and authoritative: settings, usage, uncommitted usage, time, schedules, lifecycle and database readiness. Evaluates on startup, resume, entering Watch, settings changes, limit exhaustion, schedule boundaries, midnight, and clock or time-zone changes. No access before initialization; deadline-based scheduling; revalidate on resume; with two restrictions, access returns only when both permit it.
- **M5.3 Enforcement:** stop playback and audio, prevent WebView interaction, remove or suspend the WebView with a verified mechanism, then show the native blocked screen. An overlay alone is not enough, and the website's pause must not be relied on alone. Preserve login cookies. Verify during playback, full screen, scrolling or searching, return from background, a blocked-period boundary, limit exhaustion, and back navigation or external entry points. Implement background playback prevention. Settings and Usage stay accessible; no OS-wide restrictions.
- **M5.4 Blocked screen:** reason, remaining time, next permitted time, today's usage and limit, loading and error states; overlapping restrictions; automatic re-evaluation when a restriction ends; no automatic playback resume; no emergency override, snooze or bypass. Settings stay user-editable; no tamper-resistance claim.
- **M5.5 Dashboard:** actual tracked data (today, live remaining allowance, seven days, current status, upcoming restrictions). Remove the M4 placeholder only after tracking is verified. Clearing usage causes no duplicate accounting; settings changes update the policy immediately.
- **M5.6 Tests:** elapsed accuracy, delayed and suspended timers, duplicate lifecycle events, rapid tab switching, background and foreground, termination and checkpoint recovery, midnight and overnight, DST and time-zone changes, manual clock changes, overlapping restrictions, exact limit exhaustion, database write failures, clearing during a session, policy initialization failures, playback termination, full screen enforcement. Short limits and temporary schedules at runtime; Android verification and owner-assisted iPhone testing. Measure enforcement latency and accounting error. Never pass a feature on unit tests alone.
- **M5.7 Completion:** all checks, Expo Doctor and runtime regression including M1/M2 (login persistence, Shorts protection); update STATUS, architecture, requirements and ADRs; commit each verified checkpoint; report tracker architecture, policy transitions, accounting accuracy, enforcement latency, playback-termination evidence, screenshots, platform results, limitations and decisions. Stop after M5; no M6 before review.

## System engineer M3 approval and M4 authorization (2026-12-02)
M3 formally approved as a completed feasibility investigation. Approved decisions (ADR-020 accepted, ADR-021 recorded):
- ADR-020 accepted; it supersedes the earlier ad-filtering requirement. No ad filtering and no ad-filter toggle.
- Y07 is recorded as not implemented, by owner decision following the policy investigation.
- `approved_content_filter_enabled` is removed from the planned database schema.
- The investigation document is kept for future development.
- Shorts filtering remains permanently enabled.

M4 authorized: the complete digital well-being foundation (persistent storage, policy evaluation, usage statistics infrastructure and native settings screens). Automatic usage enforcement belongs to M5. Checkpoints:
- **M4.1 Database and persistence.** SDK-compatible expo-sqlite and Zustand. Versioned migrations, repository interfaces, transactional writes, validated settings, usage session persistence, daily aggregation, safe initialization, error handling and recovery. Never store Google credentials, tokens, video IDs, search terms or browsing history.
- **M4.2 Policy domain** (pure TypeScript): daily limits (enabled or disabled, configurable), multiple recurring blocked periods, weekday selection, overnight and overlapping periods, exact start and end boundaries, reset at local midnight, time-zone and DST changes, remaining usage, whether access is permitted now, next permitted time.
  - Overnight recurrence is determined by the day on which the period begins.
  - Overlapping periods are evaluated as a union.
  - Background time and time in the native settings and usage screens never count toward the daily limit.
- **M4.3 Navigation.** Watch, Usage and Settings sections. Preserve the browser implementation and the sign-in session; no unnecessary WebView remounting between native screens; define the WebView lifecycle for M5; never interfere with full-screen playback.
- **M4.4 Settings.** Daily limit on/off and duration; blocked schedule list with add, edit, delete, per-schedule enable, weekdays, start and end; validation and overlap information; clear usage data (confirmation); clear browser site data (separate confirmation). No Shorts-filter or ad-filter toggle. Investigate safe native cookie and website-data clearing (Y04) with supported platform APIs only. If complete clearing needs a custom native build, document the Expo Go limitation and implement only verified capabilities; never present an incomplete reset as successful.
- **M4.5 Usage dashboard** from persisted data: today's usage, configured limit, remaining time, progress, seven-day history, upcoming blocked periods, current policy status. Honest empty state until M5 tracks usage; synthetic data only in tests.
- **M4.6 Testing.** Database creation and migrations, settings persistence, repositories, schedule CRUD, overlapping and overnight schedules, weekday recurrence, midnight, time-zone and DST changes, daily limit calculations, invalid input, data clearing, database failures, navigation and browser session preservation. Android and the physical iPhone (Expo Go) where supported; M1 and M2 regression.
- **M4.7 Completion.** Lint, typecheck, formatting, tests and Expo Doctor; commit each verified checkpoint; update STATUS, architecture, requirements and ADRs; report with database schema, module structure, screenshots of native screens without private information, test results, limitations and decisions. No M5 work until approved.

## System engineer M2 approval and M3 authorization (2026-12-02)
M2 formally approved with documented limitations. The product owner personally verified the iPhone behavior. Approved decisions (recorded as ADR-014 to ADR-018 in `05-decisions-and-risks.md`):
- Document-start injection is accepted, with its immediate origin-checked exit on non-YouTube documents. On authentication pages the script makes no DOM change, registers no event and collects no data.
- A regular watch URL that carries a Shorts video ID is a documented MVP limitation.
- The Android popup WebView leak is deferred to M6, unless it causes security or stability problems earlier.
- Signed-in Japanese testing and direct Shorts URL testing on iOS are deferred to M6.
- Preliminary iOS runtime evidence from Expo Go is accepted.
- Shorts filtering stays permanently enabled.

M3 authorized in five steps:
- **M3.1 Investigation.** Record the ad types actually present on the current mobile website, distinguishing sponsored feed cards, sponsored search results, companion ads, promotional banners and overlays, in-stream ads and creator-integrated sponsorships. Research current YouTube terms, playback restrictions and app-store policies. Document feasibility and risks before implementation.
- **M3.2 Architecture.** Extend `src/features/filtering/`:
  - ad rules separate from Shorts rules and versioned independently
  - reuse the script generation and DOM monitoring where appropriate, without duplicate MutationObservers
  - independent filter health and diagnostics
  - ad filtering optional, and its failures never disable Shorts protection
  - a minimal configuration mechanism, not the M4 settings screen
- **M3.3 Content filtering.** Prioritize sponsored cards, banners and promotional elements.
  - Preserve ordinary video cards, playlists, comments, website controls and account functions.
  - Never hide required playback controls, and never leave an invisible ad playing.
  - Never circumvent authentication, DRM, payment restrictions or anti-ad-block enforcement.
  - If YouTube restricts playback, preserve normal playback and give a clear recovery option.
  - Promise no complete ad removal.
- **M3.4 Tests.**
  - Signed in and signed out; home, search, Subscriptions and watch pages; English and Japanese.
  - Infinite scroll and SPA transitions; playback, seeking and full screen; login and session persistence.
  - Ad filter on and off, with Shorts filtering active in both modes; failure recovery; CPU and DOM-processing overhead.
  - Android runtime tests and owner-assisted iPhone tests. Synthetic fixtures only; no personal browsing or account data stored.
- **M3.5 Acceptance.** Classify each ad type as supported, partially supported, unsupported or untested, from actual results. Run all checks and Expo Doctor, update the documentation and Git history, then stop and submit the report. No well-being work until authorized.

M3 requirement update (same day): ad filtering is implemented in M3 with a working ON/OFF toggle in a minimal settings interface.
- The preference is stored locally and applied immediately where technically possible.
- Turning it off restores normal website behavior.
- Shorts blocking stays on in both modes, and ad filtering can fail without affecting Shorts protection.
- Switching modes must not remove or reset the sign-in session.
- The temporary settings interface moves into the full settings screen in M4.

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

### 2026-12-03 — M7.4 blocked-time wheel picker (submitted for system engineer review)

**Milestone.** M7.4, Add/Edit Blocked Time time selection (owner instruction, 2026-12-03). Decision ADR-050 replaces ADR-027's stepper decision.

**Commit.** `feat(settings): add wheel picker for blocked times` (this commit; hash in the handoff). Not pushed.

**Files changed.**
- `src/features/settings/components/TimeField.tsx`: full-width Start/End row (HH:mm, 52 dp, button role, label "Start 22:00") instead of four steppers.
- `src/features/settings/components/TimeWheelDialog.tsx` (new): shared `Modal` with Hour and Minute wheels, band, Cancel, Done, settle logic, adjustable accessibility controls.
- `src/features/settings/components/timeWheel.ts` (new): row height, visible rows, offset and value arithmetic (pure).
- `src/features/settings/components/accessibilityFocus.ts` (new): moves screen-reader focus (`viewHoverEnter` on Android, `focus` on iOS).
- `src/features/settings/components/ScheduleEditorScreen.tsx`: one dialog per editor, a fresh temporary selection per opening, Done updates only the opened field of the draft, focus returns to the row.
- Tests: `tests/unit/wellbeing/screens.test.tsx` (editor tests rewritten around the picker; the stepper wrap test replaced by endpoint and independent-column coverage), `tests/unit/wellbeing/timeWheel.test.ts`, `tests/unit/wellbeing/accessibilityFocus.test.ts` (new).
- Docs: this file, `CHANGELOG.md`, `docs/05-decisions-and-risks.md` (ADR-050), `docs/IOS-TEST-CHECKLIST.md` (I-26), evidence `docs/evidence/m7/m74-*.png`.
- Unchanged: database schema, repositories, coordinator, schedule evaluation and enforcement; defaults (Mon–Fri, 22:00–07:00, enabled), weekday and enabled controls, equal-time and no-weekday validation, overnight text, overlap detection, save errors, delete confirmation from saved values. No dependency added.

**Commands and results.**
- `npm run check` (lint, `tsc --noEmit`, `prettier --check .`, `jest --ci --coverage`): exit 0; 693 tests in 37 suites passed (673 in 35 before). Lint reports 3 pre-existing warnings in `tests/unit/wellbeing/enforcement.test.tsx`. Coverage: `timeWheel.ts` and `accessibilityFocus.ts` 100 %; `TimeWheelDialog.tsx` 93 % statements, 76 % branches.
- `npx jest tests/unit/wellbeing/screens.test.tsx tests/unit/wellbeing/timeWheel.test.ts`: 42 passed.
- `npm run doctor` (expo-doctor 1.21.9): 20/20 checks passed.
- Editor tests cover: creation with weekday changes; exact centring of a saved 22:03–07:41 (initial offsets 22 and 3 rows, `snapToInterval` equal to the row height); a non-five-minute edit (22:17) saved only by Save; Done without a database write; Cancel, `onRequestClose` (Android Back) and the accessibility escape discarding the selection with the editor left open; reopening seeded from the draft; fixed ends and independent columns by drag, overscroll and increment/decrement; a drag released without momentum settling after the quiet period; Done during a drag or a fling committing only the final resting values, including when the other wheel is still moving and when scroll events pause during momentum; equal-time and no-weekday rejection; overnight note and overlaps from picked times; delete confirmation naming the saved period; 48 dp rows, buttons and wheels.

**Android evidence.** `Pixel_10_Pro_XL` emulator, Android 17, density 480 (3×), System WebView 145, signed out. Development build (debug APK of 2026-12-03 18:45, same native code) with Metro serving the working tree. Taps by accessibility label via `uiautomator`; offsets checked from the hierarchy (the centred row's middle at y = 1535 px in portrait).
- Layout, light portrait: dialog "Start time", Hour/Minute labels, 5 rows of 48 dp, 22 and 00 centred, nothing above 00 or below 23. PASS (`m74-dialog-light.png`, `m74-editor-rows-light.png`).
- Slow drag released with zero velocity (pointer held 0.6 s before lifting): Hour 22 → 19 after 3.3 rows and 07 → 05 after 2.4 rows, each resting centred. PASS.
- Fast fling: Minute 00 → 10, resting centred. PASS.
- Quick Done during a fling (swipe 40 ms, Done tapped in the same device shell command, screen recorded):
  - First run FAILED as a user experience: the fling reached about 31 and was pulled back to 21. Done had waited and committed 19:21, the value where the wheel came to rest, so no stale value (10) was stored; the defect was the interrupted fling (`m74-fling-defect-frames.png`). Cause: in the development build the JavaScript thread delayed scroll events by more than the 120 ms quiet period during momentum, so the wheel was snapped to an outdated offset.
  - Fix: momentum is tracked; while it lasts only momentum end (or a 1 s fallback) settles the wheel; rows are memoised. Regression test added.
  - Re-run PASS: the fling moved 21 → 44 without reversing, rested centred, and Done (pressed mid-fling) committed 19:44 after it stopped (`m74-fling-fixed-frames.png`).
- Android Back: discards the selection, the editor stays open with the earlier value. Cancel: same; reopening shows the draft value again. PASS.
- Dark mode, portrait and landscape: readable band and values; in landscape 3 rows, Cancel and Done inside the safe area; values kept across rotation with the dialog open. PASS (`m74-dialog-dark.png`, `m74-dialog-dark-landscape.png`).
- 2× text: portrait 5 rows of 72 dp; landscape 1 row of 72 dp with Cancel and Done fully visible; drag and fling work in the one-row layout (Done committed 21:02 as shown). PASS (`m74-dialog-dark-2x.png`, `m74-dialog-dark-2x-landscape.png`).
- TalkBack 17: each column is one SeekBar node ("Hour, 22"); the rows are not reachable separately. Focus on open first stayed in the editor and on close went to "Navigate up": React Native's `focus` event is ignored by TalkBack. Fixed with a hover-enter event: focus now moves to "Start time" on open and back to the Start row on close (`m74-talkback-open-focus.png`, `m74-talkback-return-focus.png`). PASS for focus. **Adjusting a column with TalkBack gestures or volume keys: NOT RUN.** adb-injected swipes were not recognised as TalkBack gestures (swipe right did not move focus either); increment and decrement are covered by unit tests only.
- Persistence: picked 19:07–09:11 (drags), Add; Settings listed "Weekdays · 19:07–09:11 (next day)". Reopened: both fields centred on 19/07 and 09/11. Changed Start to 19:13; Delete confirmation named the saved "Weekdays · 19:07–09:11 (next day)"; cancelled, saved, cold restart listed 19:13. The test period was then deleted. PASS.
- Standalone release build with M7.4: NOT RUN (not built in this change).
- Emulator restored: original release APK reinstalled in place (SHA-256 `25030c26…`, data kept, the owner's single blocked time unchanged), light mode, portrait with auto-rotate, font scale 1.0, TalkBack off, TalkBack notification permission flags back to their original values. TalkBack's first start showed its notification prompt, which was declined. Volume keys were pressed six times while testing TalkBack (net zero, possibly on different streams); check the emulator volume if it seems changed.

**iOS evidence.** NOT RUN (no iPhone available to the implementation engineer). Expo Go checks with VoiceOver and the 12-hour setting are I-26 in `docs/IOS-TEST-CHECKLIST.md`. Native iOS remains NOT RUN.

**Acceptance.** W02 (blocked periods) and W03 rules unchanged and passing in unit tests; Settings editing through the picker PASS on Android; TalkBack adjustment NOT RUN; iOS NOT RUN.

**Known limitations.**
- In the one-row layout (landscape at the largest text sizes) no neighbouring values are visible.
- The 120 ms quiet period and 1 s momentum fallback are tuned on the Android emulator only.
- Dialog focus behaviour on iOS (`focus` event, iOS `Modal`) is untested.

**Decisions required.** Confirm that the owner's instruction is the design approval for M7.4 (the instruction asked for implementation "after the product owner approves this design"). Review ADR-050.

**Recommended next step.** System engineer review of M7.4; the owner runs I-26 in Expo Go and a TalkBack adjustment check by hand on the emulator or a phone. The M7.2 landscape correction and the backup correction remain separate, pending authorization.

### 2026-12-03 — M7.1 design system and M7.2 native navigation (submitted for system engineer review)

#### M7.1 and M7.2 completion report
- **Milestone:** M7.1 (shared design system) and M7.2 (native navigation), as authorized on 2026-12-03. Stopped after M7.2 for review.
- **Commits:**
  - `7d8bc2b` `feat(ui): add a shared design system (M7.1)`.
  - M7.2 code: `7a30857` `feat(navigation): remove the browser toolbar and add icon tabs (M7.2)`.
  - Docs and evidence: the docs commit that adds this report (hash in `git log`).
- **Files changed:**
  - **M7.1 (20 files):**
    - Dependencies: `package.json` and `package-lock.json` gain `@expo/vector-icons` 15.1.1, `expo-font` 58.0.12 and `expo-asset` 58.0.21, all via `npx expo install`. `app.config.ts` registers the `expo-font` and `expo-asset` plugins.
    - Theme: `src/shared/theme/tokens.ts` (new), `colors.ts` (separator and switch colors) and `navigationTheme.ts` (new). `src/app/_layout.tsx` applies the navigation theme.
    - Components: `src/shared/components/ui.tsx` (`FilledButton`, `StatusNote` and `Metric`, plus tokens), `AppSwitch.tsx` (new) and `Icon.tsx` (new).
    - Screens moved to tokens and `AppSwitch`: Settings, the schedule editor, `TimeField`, the website-data section, Usage, the blocked screen, the Shorts covers, and the browser error view ("Try again" and "Go to home page" as filled buttons).
    - Tests: `tests/unit/designSystem.test.tsx` (new).
  - **M7.2:**
    - Removed: `src/features/browser/components/BrowserToolbar.tsx`.
    - New: `src/features/browser/navigation/pageTone.ts` and `src/shared/layout/tabBar.ts`.
    - Changed: `src/app/(tabs)/_layout.tsx`, `BrowserScreen.tsx`, `useBrowserController.ts` (no `goBack` or `reload`; adds `pageTone`), `WatchGate.tsx` (`useWatchAllowed`), `ScreenSafeArea.tsx` and `useIsLandscape.ts`.
    - Tests: `pageTone.test.ts` and `tabBar.test.ts` (new), and updated `browserNavigation`, `suspension`, `navigation` and `enforcement` tests.
  - **Docs:**
    - This file, `02-architecture.md`, `05-decisions-and-risks.md` (ADR-045 to ADR-049), `KNOWN-LIMITATIONS.md`, `IOS-TEST-CHECKLIST.md` (I-02, I-03, I-24), `01-requirements.md`, `03-development-plan.md`, `CHANGELOG.md` and `CLAUDE.md`.
    - 17 native-only screenshots in `docs/evidence/m7/` (`m71-*` and `m72-*`).
- **Commands and results:**
  - `npm run check` (lint, typecheck, Prettier, Jest with coverage): exit 0 at the M7.1 commit (33 suites, 644 tests) and after M7.2 (35 suites, 673 tests).
  - `npm run doctor` (expo-doctor 1.21.9): 20/20 checks passed, exit 0.
  - `.\gradlew.bat assembleRelease` (after M7.2): BUILD SUCCESSFUL in 3m 14s, exit 0, with a 96.2 MB APK. `adb install -r` succeeded, and `pkgFlags` does not list DEBUGGABLE.
  - Device steps used `adb` with taps by accessibility label (`uiautomator dump`), except taps inside the website.
- **Android evidence:** emulator `Pixel_10_Pro_XL`, Android 17, WebView 145, development build on Metro, signed out; plus the standalone release build where noted.
  - **Tab bar:**
    - Exactly three tabs (Watch, Usage and Settings), each an outline icon over its label, in equal thirds (448 dp each).
    - Height 57.7 dp measured at font scale 1.0 (bounds 2747–2920 px at 3 px per dp; 58 dp specified), with 24 dp icons. Accent for the active tab, secondary gray for inactive.
    - Hairline separator, no elevation. No Back, Home or Reload anywhere, and no overflow menu or floating button.
  - **Reclaimed space:**
    - The WebView grew from 823.0 dp to 862.3 dp, a gain of 39.3 dp.
    - Native chrome below the page went from 97 dp (a 48 dp toolbar plus a 49 dp tab bar) to 58 dp.
    - Before and after crops: `m72-before-toolbar-tabbar-light/dark.png` and `m72-after-tabbar-light/dark.png`.
  - **Navigation:**
    - From a video page, hardware back returned to the home page. The website's YouTube logo led home.
    - Website full screen covered the whole window with no tab bar visible (portrait and landscape), and hardware back left full screen.
  - **No remount:** the development log's `webview-created` count did not change across tab switches and rotations.
  - **Landscape:**
    - On a watch page, the tab bar was hidden and the video had the full height.
    - Usage, Settings and the blocked screen kept the tab bar (`m72-landscape-usage-light.png`, `m72-landscape-settings-light.png`, `m72-blocked-limit-landscape-light.png`).
    - A device run found the tab bar hidden over the blocked screen in landscape, with its options below the fold. This was fixed before commit (`useWatchAllowed`) and verified again on the device.
  - **Limits and schedules:**
    - The daily limit switched on gave `[policy] event=blocked trigger=settings reasons=limit`, and the blocked screen replaced the WebView.
    - Moving the weekday period's start to 19:00 (at 19:09) gave `reasons=schedule`.
    - Turning the limit off and restoring 22:00 gave `event=allowed`, and Watch reopened at the home page.
  - **Areas around the page:**
    - On a watch page, the status-bar strip and the landscape side bands were `#0F0F0F` with light status icons. They were white again after returning home in light mode.
    - In dark mode they matched the website's dark masthead.
    - Partial in light mode: the website sometimes draws a light area below the player, or a white left margin in landscape, beside the dark strip.
  - **Dark-mode flash:**
    - A cold start in dark mode was captured as 45 back-to-back screenshots (about 0.6 s apart).
    - One frame (`m72-flash-dark-f15.png`, kept outside the repository) shows the website's own top bar painted white while the rest of the page skeleton, the WebView background and the native areas are already dark.
    - Cause: the website's first paint, so it is not fixable without changing the page. Documented in `KNOWN-LIMITATIONS.md`.
  - **Larger fonts:**
    - At font scale 1.3 the bar measured 62.7 dp; at 2.0, 73.7 dp. Labels were not clipped (`m72-tabbar-font-1.3-dark.png`, `m72-tabbar-font-2.0-dark.png`).
    - The font-size change relaunched the Android activity, an existing and already documented limitation.
  - **Shorts:**
    - The development log showed `[shorts-filter] ok=true version=2026.12.03-1` on the home page in both themes.
    - The website's bottom bar showed only Home and You.
  - **Standalone build:** the release APK, with Metro stopped, shows the three tab icons and labels (fonts loaded from the embedded bundle), the website on Watch, and Settings (`m72-release-tabbar-light.png`, `m72-release-settings-light.png`). It stays installed on the emulator in place of the development build.
  - **Screenshots of the website** (home, video, back, logo, landscape, full screen, dark, flash frames and font scales) are in `C:\dev\GooDTubeV2-review\m7-screenshots\m72-*.png` on the development PC, following the M6 rule.
  - **Device state restored:** font scale 1.0, light mode, automatic rotation, daily limit off, and the weekday period 22:00–07:00.
- **iOS evidence:** NOT RUN. The checklist is updated for the removed toolbar (I-02, I-03, I-24).
- **Acceptance IDs:**
  - Q02 (native UI) improved on Android.
  - Y03 navigation passes on Android with hardware back and the website logo, without the toolbar.
  - Login persistence was not re-run signed in, by owner deferral. Only the session handling code paths are unchanged.
  - Everything else is unchanged: W03 and W04 enforcement were re-checked above, and Shorts health is ok.
- **Known limitations** (added to `docs/KNOWN-LIMITATIONS.md`):
  - There is no native Reload: a page that loads but looks wrong is recovered by navigating on the website or by backgrounding the app.
  - The website's light variants can still meet the dark strip.
  - The website's one-frame white top bar during the first paint in dark mode.
  - The website takes a theme change only after an app restart.
  - The black tab bar sits next to the website's `#0F0F0F` bottom bar in dark mode.
- **Decisions required:**
  - Acceptance of ADR-045 to ADR-049.
  - Whether the page-tone edge matching (ADR-049) should stay, given that the website's watch page is not always dark in light mode. The alternative is to always follow the system theme.
- **Recommended next step:** system engineer review of M7.1 and M7.2. Then a new authorization for any further M7 work (Usage, Settings, the editor, the blocked screens, branding).

### 2026-12-03 — M7.0 UI audit and design preparation (submitted for design review)

#### M7.0 completion report
Written for: the system engineer and the owner (design review).

- **Milestone:** M7.0, an audit only. No application code, dependency or configuration was changed.
- **Commit:** the M7.0 documentation commit that adds this report (hash in `git log`).
- **Files changed:**
  - New: `docs/research/m7-ui-audit.md`, and 26 native-screen screenshots in `docs/evidence/m7/`.
  - Updated: `docs/STATUS.md`, `docs/05-decisions-and-risks.md` (M6 review decisions, M7 constraints), `docs/MVP-ACCEPTANCE.md`, `docs/03-development-plan.md`, `docs/01-requirements.md`, `CLAUDE.md` (project state).
- **Commands and results:**
  - `npm run check` (lint, typecheck, Prettier, Jest with coverage): exit 0, 32 suites, 633 tests. This is unchanged, because no code changed.
  - The screenshots were taken with `adb exec-out screencap`. Taps were made by accessibility label (`uiautomator dump`), except taps inside the website page.
- **Android evidence:** emulator `Pixel_10_Pro_XL`, Android 17, WebView 145, standalone release build, signed out.
  - The 34 screenshots cover all ten requested groups; the coverage table is in the audit.
  - 26 native screens are in the repository. The 8 frames that show the website are in `C:\dev\GooDTubeV2-review\m7-screenshots\` on the development PC, following the M6 rule that website screenshots stay outside the repository.
  - Not captured: "Checking viewing limits" (too brief), the storage error screens (they need an injected fault), the Shorts covers (the release build cannot open a `/shorts` URL directly), and font scale 2.0 (reviewed in M6.5).
  - Temporary settings (a 17:00–07:00 blocked time, the daily limit on, dark mode, landscape, airplane mode) were restored afterwards: limit off at 5 min, one weekday period 22:00–07:00, light mode, automatic rotation, network on.
- **iOS evidence:** none (NOT RUN).
- **Acceptance IDs:** none changed. The audit lists Q02-related findings for the design review.
- **Main findings** (27 in total, in `docs/research/m7-ui-audit.md`):
  - On Watch, three text-only bars are stacked below the website (about 204 dp of 997 dp), and "Home" has two meanings.
  - The native chrome is light around the website's dark watch page, and white bands frame the page in landscape.
  - Switches use the platform teal instead of the accent.
  - The editor's actions have no hierarchy.
  - The blocked screen's reasons are generic, and it has no header.
  - Disabled controls are under 2:1 contrast.
  - Ten font sizes and eleven spacing values are used with no scale; `Metric` is duplicated, and there are three separate button styles.
  - No icon library is installed.
- **Known limitations:** the screenshots come from one emulator and are Android only. The white first-paint flash in dark mode was observed but its cause was not investigated.
- **Decisions required:** the seven design questions at the end of the audit. Approval of any icon dependency before installation.
- **Recommended next step:** design review. Then an M7 implementation authorization naming the approved changes and any approved dependency.

### 2026-12-03 — M6 Stabilization, verification and acceptance (complete on Android; awaiting system engineer review)

#### M6 completion report
Written for: the system engineer (via the owner).

- **Milestone:** M6.1–M6.8. M6.4 signed-in cases and M6.7 (iPhone) NOT RUN by owner decision.
- **Commits:** `31fafcc`, `e84964a`, `5d7a696`, `bc18956`, `90899f6`, `f938136`, `0610899`, `8c0ed74`, `04dad18`, `b2dd48d`, `d9b9b3a`, `8c25b70`, `16d0793`, `da99899`, `befb5f8`, `5525e42`, `a1a0fe2`, `668b80a`, `8d6774b`, `6d7b601`, `163922a`, `61c322c`, `2c81d96`, `bb4a19d`, `42b0b4e`, `e7a3d2b`, and the final documentation commit that adds this report. Every fix is a separate commit with regression tests (`CHANGELOG.md`).
- **Files changed (M6 overall):**
  - Browser: `src/features/browser/` (new windows, decision-timeout recovery, media hold, accessibility hiding), `modules/webview-guard` (keep sign-in pages).
  - Well-being and storage: `src/features/wellbeing/state/` and `policy/` (bounded evaluation, engine handover), `src/storage/` (bounded open, `busy_timeout`), `src/platform/timeZone.ts`.
  - Filtering: `src/features/filtering/shorts/rules.ts` and `script/pageScript.ts` (fallback Shorts tab).
  - UI: `src/shared/components/` (`ScreenSafeArea`, 48 dp targets), `src/shared/layout/useIsLandscape.ts`, the Usage, Settings and editor screens.
  - Tests: `tests/`.
  - Docs: README, CLAUDE.md, `docs/01`–`05`, STATUS, `MVP-ACCEPTANCE.md`, `KNOWN-LIMITATIONS.md`, `MAINTENANCE.md`, `IOS-TEST-CHECKLIST.md`, `CHANGELOG.md`, `docs/research/m6-audit.md`, `docs/research/m6-regression.md`.
- **Commands and results (2026-12-03):**
  - `npm run check` (lint, typecheck, Prettier, Jest with coverage): exit 0, 32 suites, 633 tests.
  - Clean clone of `e7a3d2b` (`git clone`, `npm ci`: 1 334 packages; `npm run check`): exit 0, 32 suites, 633 tests.
  - `npm run doctor` (expo-doctor 1.21.9): exit 0, 20/20.
  - `.\gradlew.bat assembleRelease`: BUILD SUCCESSFUL (18 min 46 s first, 2 min 37 s after the Codex fixes).
  - `npm audit --omit=dev`: the known moderate `glob`/`minimatch` advisories in build tooling (see "Known issues"); nothing new.
- **Android evidence:** emulator `Pixel_10_Pro_XL`, Android 17, WebView 145. Codex also ran a separate fresh `Medium_Phone_API_37.0` emulator.
  - M6.2/M6.3 audit: `docs/research/m6-audit.md`.
  - M6.4 signed-out regression and M6.5 UI review: `docs/research/m6-regression.md`.
  - M6.6 standalone build: same file, section "M6.6", and `docs/CODEX-TEST-REPORT.md`.
  - Each result is labeled runtime, simulated or unit. Screenshots stay outside the repository.
- **iOS evidence:** none in M6. NOT RUN (owner unavailable until MVP development is complete). The checklist is `docs/IOS-TEST-CHECKLIST.md` (I-01 to I-25 in Expo Go, N-01 to N-04 native).
- **Acceptance IDs:** see `docs/MVP-ACCEPTANCE.md`.
  - Android PASS: Y01, Y02, Y03, Y05, Y06 signed out (EN, JA), W01–W06, Q01–Q03.
  - Y04: PASS from M1 and M5; the M6 re-run is NOT RUN.
  - Y06 signed-in Japanese: NOT RUN.
  - Y07: not implemented (ADR-020).
  - iOS: all NOT RUN in M6.
- **Known limitations:** `docs/KNOWN-LIMITATIONS.md`, including:
  - the 30 s gap bounds;
  - the app-switcher overview and notification shade;
  - test signing with a placeholder identifier;
  - Shorts checked only on the signed-out home page in the standalone build.
- **Decisions required:**
  - Review ADR-032 to ADR-041.
  - The gap threshold (ADR-042; recommend keeping 30 s).
  - The app-switcher overview (ADR-043; recommend accepting it for the MVP).
  - Owner: final identifier and signing (ADR-044); a time for the signed-in re-run and the iPhone checklist.
- **Recommended next step:**
  1. System engineer review of M6.
  2. The owner-assisted signed-in Android re-run on the standalone build.
  3. The owner's iPhone checklist.
  4. Final signing after the owner's identifier decision.
  - No post-MVP features until authorized.

### 2026-12-03 — M5 Tracking and enforcement (conditionally approved by the system engineer 2026-12-03; iPhone check deferred)

#### M5 completion report

- **Milestone:** M5 (M5.0–M5.7). Built: usage tracking, the access coordinator, enforcement on the Watch route with background playback prevention, the native blocked screen and the live Usage dashboard. The M4 placeholders ("not enforced yet", `USAGE_TRACKING_ACTIVE`) are removed. No override, snooze or emergency access exists.
- **Commits:**
  - `8f3d5a0` chore(deps): update expo and expo-router to SDK 58 patch releases (M5.0)
  - `0827143` feat: enforce local viewing limits and schedules (M5.1–M5.5, tests, ADR-028 to ADR-031, architecture, requirements, plan and testing notes, screenshots)
  - this report, in a `docs(status):` commit
- **Files changed (`0827143`):**
  - new: `src/features/wellbeing/tracking/usageTracker.ts`, `policy/accessCoordinator.ts`, `policy/deadlines.ts`, `state/wellbeingEngine.ts`, `components/WatchGate.tsx`, `components/BlockedScreen.tsx`, `src/platform/appLifecycle.ts`, `src/app/+not-found.tsx`, `modules/webview-guard/` (Android)
  - changed: `src/platform/clock.ts` (monotonic clock, scheduler), the well-being store, provider and production dependencies, `BrowserScreen` and `useBrowserController` (suspension and resume point), the Watch route, the Usage and Settings screens, `presentation/format.ts`
  - removed: `src/features/wellbeing/trackingStatus.ts`
  - tests: `tests/support/fakeTime.ts`; `usageTracker.test.ts`, `accessCoordinator.test.ts`, `enforcement.test.tsx`, `m5Helpers.test.ts`; updated screen tests and test dependencies
- **Tracker architecture (M5.1, ADR-028):**
  - Counting = app `active` ∧ Watch focused ∧ access allowed ∧ WebView mounted. This includes browsing, searching, loading and full screen. It excludes the background, a locked screen, iOS `inactive`, the Usage, Settings and editor screens, blocked periods, and the loading and storage-error screens.
  - Elapsed time is the difference of `performance.now()` readings, taken when each operation is called (so a stop queued behind a write adds nothing). It is assigned to local dates by the wall clock at the end of each span and split at local midnight. No per-tick counting.
  - Checkpoints are numbered and written every 5 s while counting and on every stop (lifecycle change, leaving Watch, a block, a settings change). A failed checkpoint is resent unchanged before anything new, so a write whose reply was lost is a duplicate and is ignored. A session row opens at the first checkpoint and closes on stop.
  - A gap above 30 s between measurements (the JS thread did not run) is not counted. On startup, sessions left open by a killed process are closed at their last checkpoint: unknown time is never counted, and the maximum loss is one checkpoint interval (5 s) plus the time a write takes.
- **Policy transitions (M5.2, ADR-029):**
  - States: `initializing` (blocked screen, "Checking viewing limits") → `ready` (allowed or blocked) or `error` (storage; blocked screen with Try again). Nothing is allowed before the first evaluation.
  - Evaluations are serialized and run on startup, lifecycle changes, Watch focus, browser presence, settings changes, usage clearing, retry, the next deadline (limit exhaustion while counting, blocked period start or end, local midnight) and a 5 s watchdog while not in the background. The watchdog also detects wall-clock and UTC-offset changes.
  - Allowed → blocked: limit reached, a blocked period starts, storage fails, or usage cannot be saved. Blocked → allowed: only when every applying restriction has ended (the next allowed time accounts for all of them).
  - After a return from the background the previous decision is not trusted (`revalidating`) until an evaluation begun after the return has finished; the browser stays suspended meanwhile.
- **Enforcement (M5.3, ADR-030, ADR-031):** when access is not granted, `WatchGate` renders `BlockedScreen` instead of the browser, so the WebView is unmounted (its renderer process ends). No overlay and no page script decide anything. In the background the browser is suspended (unmounted); on Android `modules/webview-guard` loads `about:blank` in every WebView in the native pause callback, because Fabric applies the unmount only after the activity resumes. Cookies and storage are not touched. When access returns, Watch opens at the home page; after the background it reopens the last allowed page (never a Shorts route or sign-in page). Unknown app links redirect to the gated Watch tab.
- **Commands and results** (2026-12-03, at `0827143`):
  - `npm run check`: exit 0 — lint, typecheck, Prettier check, 26 suites / 561 tests.
  - Coverage: all files 96.7% statements, 90.8% branches. `wellbeing/policy` 95.0% / 98.1% (`deadlines.ts` 100%); `wellbeing/tracking` 98.2% / 90.9%; `WatchGate.tsx` 100%; `BlockedScreen.tsx` 96.7% / 81.3%; `UsageScreen.tsx` 100% / 95.3%.
  - `npm run doctor`: exit 0, 20/20.
  - Android build: the development build with `webview-guard` was built with `npx expo run:android --device emulator-5554 --no-bundler` during M5 (exit 0); no native change since.
  - M5.0 (`8f3d5a0`): `npx expo install expo expo-router` (patch releases only), Android rebuild and runtime regression passed before the commit; Expo Doctor 20/20 above.
- **Automated tests (M5.6):** elapsed accuracy; delayed and suspended timers; duplicate lifecycle events; rapid tab switching; background and foreground; kill and checkpoint recovery; midnight and overnight; DST and time-zone changes; manual clock changes (forward and back); overlapping restrictions; exact limit exhaustion (blocked at 60 000 ms, not at 59 999); write failures (access denied until a save succeeds, time then counted once); clearing during a session; storage initialization failures and retry; WebView removal at exhaustion, at a schedule start, in the background, and when a block began in the background (with a slow checkpoint write, the case found on the device); no browser before the policy is known; unknown app links; events arriving during an evaluation. Playback termination and full screen are verified on the device only (tests use a stand-in WebView).
- **Android evidence** (emulator `Pixel_10_Pro_XL`, API 37, WebView 145, development build, signed out, Asia/Tokyo, Thursday 2026-12-03 09:50–11:30). Evidence comes from `[policy]`/`[usage]` development logs, `GooDTubeWebViewGuard`, `dumpsys audio`, ActivityManager renderer-process records, UI hierarchy dumps (WebView present or not) and a copy of the app database read with `node:sqlite`. Short limits (1 min) and temporary 5-minute blocked times were used.

| Run | Situation | Decision latency (after the deadline) | Media / WebView end | Result |
|---|---|---|---|---|
| R2 | 1-min limit during playback | 78 ms (09:57:51.861) | audio player stopped +120 ms; no WebView, no DevTools page | PASS |
| R4 | full screen playback at a blocked-period start (10:15) | 42 ms | audio stopped +215 ms; full screen gone, no WebView | PASS |
| R3a | browsing the home page at 10:25 | 24 ms | renderer process ended +162 ms | PASS |
| R3b | search results page at 10:45 | 75 ms | renderer ended +223 ms | PASS |
| R3c | swiping continuously 10:54:56–10:55:07 across 10:55 | 65 ms | renderer ended +446 ms; later swipes landed on the blocked screen | PASS |
| R8 | block ends while on Usage (10:30), on Watch (10:40, 11:25) | 12, 8, 9 ms | Usage switched to "available"; Watch reopened at `/`, nothing playing | PASS |
| R10 | block starts while in the background (11:05, 11:20) | blocked 130 ms after resume (11:20) | no new WebView renderer started (11:20) | FAIL at 11:05, fixed, PASS at 11:20 |
| R5 | background during playback | — | guard unloaded the page within ms, audio stopped +580 ms; 0 active players 5 s later | PASS |

  - **R10 defect, found and fixed:** at 11:05 the resume showed the stale "allowed" decision for 605 ms; a new WebView renderer started and was destroyed 0.4 s later (no audio was observed). Fixed with the `revalidating` state and a regression test that fails without it; repeated at 11:20 with no renderer started.
  - **Settings change (R9):** raising the limit, moving a blocked time and switching the limit applied immediately (`trigger=settings`), in both directions.
  - **Kill (R6):** process killed 2.63 s after the last checkpoint; on relaunch the session was closed at that checkpoint and the startup total equalled the database total. Loss 2.63 s (bound 5 s).
  - **Back and external entry points (R7):** Back on the blocked screen leaves to the launcher; launcher relaunch, `goodtube://`, `goodtube:///watch` and `goodtube:///shorts/…` all show the blocked screen with 0 WebViews; `goodtube:///usage` opens Usage. Before the `+not-found` route, `goodtube:///watch` showed expo-router's "Unmatched Route" page (no WebView, but a Sitemap link); now it redirects to Watch.
  - **Accounting accuracy:** R2 counted 60 052 ms to the block, about 2 ms from the logged interval. Session 11 counted 20 028 ms, equal to its timestamps. After clearing usage, a session counted 22 240 ms against 22 209 ms from its start to the stop request (+31 ms, 0.14%), and the day total equalled the session. While blocked, the total moved by 1–3 ms (rounding at the stop).
  - **Clear usage (M5.5):** the total went to 0 and the next session counted only new time; no duplicate.
  - **Dashboard:** today, the live remaining time, seven days, current status and upcoming restrictions from tracked data (`android-usage-live.png`, `android-usage-while-blocked.png`).
  - **M1/M2 regression (11:25–11:27):** search results: 27 Shorts elements, 0 visible, 38 visible video links; filter health `ok=true css=true`. A Shorts link click (`blocked=click`) and a direct Shorts navigation (`blocked=navigation-veto`) were refused; the page stayed on results. A video played after a tap (an ad was showing first). Background during playback and resume: the page reopened at `/watch`, the website autoplayed it muted, no app audio player active. Full screen: see R4.
  - **Signed in (owner signed in on the emulator, 11:30; nothing account-specific recorded; checks used page indicators only: account avatar present, no "Sign in" control):**
    - Login persistence: signed in after a force-stop and relaunch (new process), after a block and unblock (the WebView was removed and recreated), and after the background guard unloaded the page and the app resumed. PASS.
    - Signed-in website-data reset (Y04, requested before M6): Settings → Clear website data and sign out → confirm. "Website data cleared. The Watch page was restarted, signed out." appeared; the page then showed no account avatar, the generic "You" icon and the signed-out home page. PASS. The emulator is signed out since.
  - **Not run:** a device time-zone or clock change (covered by unit tests only).
  - **Screenshots** (native screens only, `docs/evidence/m5/`): `android-blocked-limit.png` (limit, overlapping with the 22:00–07:00 period: "Tomorrow at 07:00"), `android-blocked-schedule-after-fullscreen.png`, `android-blocked-schedule-countdown.png`, `android-usage-live.png`, `android-usage-while-blocked.png`.
- **iOS evidence:** NOT RUN — deferred by the owner until MVP development is complete (2026-12-03). Expo Go has no `webview-guard`; iOS relies on the system suspending the app. Steps:
  1. `npm run start:go`, open the project in Expo Go.
  2. Settings: limit on, 1 minute. Play a video on Watch; within about a minute of foreground time the blocked screen should appear and the sound stop. Note the time it took.
  3. Usage and Settings must stay usable; switch the limit off: Watch should return at the home page with nothing playing.
  4. Add a blocked time starting in 2–3 minutes; play a video in full screen; at the start time the video should close and the blocked screen show a countdown. Wait for the end: Watch returns by itself.
  5. Play a video, press Home or lock the phone for 30 s: no sound in the background. Reopen: the page returns, nothing plays aloud.
  6. Delete the temporary blocked time and switch the limit off.
  7. The M4 steps (in the M4 report) can be done in the same session.
- **Acceptance:**

| ID | Result | Evidence / note |
|---|---|---|
| W01 daily limit | PASS on Android; iOS NOT RUN | R2, R9; unit tests (exact exhaustion, midnight reset) |
| W02 blocked periods | PASS on Android; iOS NOT RUN | R3, R4, R8, R10; unit tests (overnight, overlap, DST) |
| W03 usage tracking | PASS on Android; iOS NOT RUN | Accounting figures above; R6; unit tests |
| W04 enforcement | PASS on Android after the R10 fix; iOS NOT RUN | Table above; R7 |
| W05 dashboard | PASS on Android; iOS NOT RUN | Screenshots; clear usage |
| W06 local preferences | PASS on Android (M4); unchanged | — |
| Y02 audio stops when blocked | PASS on Android | R2, R4, R5 |
| M1/M2 regression | PASS on Android, including signed-in login persistence; iOS NOT RUN (deferred) | Above |
| Y04 signed-in reset | PASS on Android (real signed-in session) | Above |

- **Known limitations:**
  - A wall-clock or time-zone change is noticed by the 5 s watchdog, so it can take up to 5 s to apply. Android has no broadcast for it without more native code.
  - After the background, the last page reloads and the website autoplays its video muted; the app does not prevent website autoplay.
  - The background guard exists only in Android development and native builds; Expo Go (iOS) has none.
  - A kill loses up to 5 s plus the write time; usage is never invented.
  - No tamper resistance: the user can change settings, the device clock or app data (ADR-007).
  - In-stream ads now appear (a sponsored pre-roll at 10:07 and an ad on a watch page at 11:26). M3 found none; ADR-020 assumed "no ads show". Nothing was changed.
  - Development builds only: once, at 10:20, a block did not end on time in a JS instance that had just hot-reloaded a new route file while the "Unmatched Route" page was shown. It stayed blocked (fail closed) until a JS reload. Not reproduced in five boundaries afterwards, including one with the same hot reload (8–81 ms). A full JS reload also logs one `write-failed` from the old instance (dev only).
  - If storage never answers at startup, Watch stays on "Checking viewing limits" without a retry button (no timeout).
- **Decisions required (system engineer):**
  1. Approve ADR-028 to ADR-031 (tracker, coordinator, enforcement with the Android `webview-guard` module and the resume rule, return at home with no override).
  2. The 5 s detection of clock and time-zone changes: accept, or add native time-change broadcasts in M6?
  3. Resume after the background reopens the last allowed page (muted autoplay by the website). Keep, or always return at the home page?
  4. Ads are now observed on the website. ADR-020 was based on "no ads show": does the owner want to revisit it? (No action taken.)
  5. A timeout and Try again for a storage open that never answers: M6?
  6. Gate: approve M5 on Android evidence, with the iPhone checks deferred by the owner until MVP development is complete?
- **Recommended next step:** system engineer review of M5. No M6 work until approved. The iPhone checks follow after MVP development (owner decision).

### 2026-12-03 — M4 Well-being foundation (conditionally approved by the system engineer 2026-12-03; iPhone check pending)

#### M4 completion report

- **Milestone:** M4, the well-being foundation (M4.1–M4.7). Built: storage, the policy domain, navigation, Settings, the blocked time editor, the Usage dashboard and Y04 website data reset on Android. Not built (M5): usage tracking, access enforcement and the blocked screen. `USAGE_TRACKING_ACTIVE` is `false`, and the screens say that limits are "not enforced yet".
- **Commits:**
  - `3448e64` docs: M3 approval and M4 authorization
  - `fd93284` feat(wellbeing): add local storage and policy domain (M4.1, M4.2)
  - `f341f7d` feat(wellbeing): add Watch, Usage and Settings navigation and screens (M4.3–M4.5)
  - `9c465cb` fix(usage): describe an active blocked period by its end time (found on the device)
  - `dc93cc4` feat(browser): clear website data on Android (Y04)
  - this report and the documentation updates, in a `docs:` commit
- **Database schema (version 1):**
  - `app_settings`: a single row; daily limit on/off and 1–1440 minutes.
  - `blocked_windows`: integer ID, enabled, weekday mask, start and end minute.
  - `daily_usage`: local date and milliseconds.
  - `usage_sessions`: for idempotent checkpoints in M5.
  - The full SQL is in `02-architecture.md` → Persistence; changes from the proposal are in ADR-022.
  - No account data, URLs, video IDs, search terms or history are stored; a test checks the column names.
- **Module structure** (`02-architecture.md` → Repository tree):
  - `src/storage/`: connection, operation queue, transactions, migrations, row parsing, errors.
  - `src/features/wellbeing/`: pure `domain/`, SQLite `repositories/`, Zustand `state/`, `presentation/`.
  - `src/features/dashboard/`, `src/features/settings/`: native screens.
  - `src/features/browser/session/` and `modules/site-data/`: website data reset.
  - `src/app/(tabs)/`: Watch, Usage and Settings tabs; `src/app/schedule-editor.tsx`.
- **Dependencies:** new are expo-sqlite, zustand and @types/node (dev). The Shorts filter and the URL policy are unchanged.
- **Commands and results** (2026-12-03, at `dc93cc4`):
  - `npm run check`: exit 0. It runs lint, typecheck, Prettier check and 22 suites / 487 tests.
  - Coverage:
    - all files: 96.9% statements, 90.0% branches
    - `wellbeing/domain`: 99.0% statements, 98.3% branches
    - `wellbeing/repositories`: 96.7% statements, 94.4% branches
    - `src/storage`: 93.5% statements, 85.3% branches
  - `npm run doctor`: exit 1, 19/20. Only the SDK patch check fails, because expo 58.1.1 and expo-router 58.0.34 were published during M4 (installed: 58.1.0 and 58.0.33). It passed 20/20 at `fd93284`. See the decisions below.
  - `npx expo run:android --device emulator-5554 --no-bundler`: exit 0 (BUILD SUCCESSFUL; site-data 0.1.0 and expo-sqlite 58.0.18 linked).
- **Automated tests (M4.6):**
  - Database: creation, migrations, refusing a newer schema, rollback, failure injection, recovery by deleting and recreating.
  - Repositories: settings persistence, schedule CRUD, validation, idempotent checkpoints, midnight split, clearing usage while keeping settings.
  - Domain:
    - weekday recurrence; overnight, overlapping and touching periods; exact boundaries
    - midnight; DST and time-zone changes (New York, Tokyo, Lord Howe, Santiago)
    - daily limit equality; next allowed time
  - Store and screens: loading, error and recovery states, writes and their errors, confirmation dialogs.
  - Navigation: the tabs keep the Watch WebView mounted; back on Usage returns to Watch.
  - Website data: the unavailable, failure and success paths; the WebView is recreated after success.
- **Android evidence** (emulator `Pixel_10_Pro_XL`, API 37, WebView 145, dev build, signed out, Asia/Tokyo, Thursday 2026-12-03 00:36–00:50):
  - **Settings stored in SQLite:**
    - Limit on, 90 minutes; blocked time Mon–Fri 22:00–07:00 added in the editor.
    - Both survived a full JavaScript reload and a force-stop and relaunch; the switches were still on.
  - **Usage screen:**
    - Status: "Browsing would be blocked. A blocked period is active. Allowed again today at 07:00."
    - Today: used 0 min, limit 1 h 30 min, remaining 1 h 30 min. All seven days show 0 min, since tracking is not active.
    - The upcoming blocked time read "Now until Wed 22:00 – Today 07:00". Fixed to "Now, until today at 07:00" (`9c465cb`) and checked again on the device.
  - **WebView kept:** a value set in the page survived switching to Usage and Settings, opening and closing the editor, hardware back and rotation.
  - **Hardware back** on Usage returned to Watch.
  - **Pause on blur:**
    - A playing video paused when Usage opened. The pause event came while the page was still visible.
    - The website then released the media when the view was hidden.
    - Back on Watch, the playback position was kept.
  - **Full screen:** website full screen covered the tab bar. Landscape hid the tab bar and the toolbar. The emulator's rotation settings were restored afterwards.
  - **Clear usage:** a confirmation dialog, then "Usage history cleared."; the limit and blocked time were kept.
  - **Clear website data (Y04):**
    - Cancel in the confirmation changed nothing.
    - The first implementation (`WebStorage.deleteAllData` + `CookieManager.removeAllCookies` + `clearCache`) removed the cookie, localStorage and IndexedDB test markers. A Cache Storage marker stayed, also after a page reload. That is an incomplete reset, so it was replaced before commit.
    - The committed implementation (`deleteBrowsingData`) removed all four markers: cookie, localStorage, IndexedDB and Cache Storage.
    - The page restarted at home. "Website data cleared…" appeared only after the native callback.
    - Cookies: 8 before and 7 after; the 7 are new cookies set by the reloaded home page. In an earlier run, Google cookies went from 5 to 0.
  - **M1/M2 regression:**
    - Video playback works.
    - The outside-link prompt appeared on an ad link and was cancelled.
    - Search works. On search results: 72 Shorts elements, 0 visible, and 28 visible video links.
    - A direct Shorts navigation was undone: back to the results, with nothing playing.
    - The filter style was present on every check.
  - **Screenshots** (native screens only, in `docs/evidence/m4/`):
    - `android-schedule-editor.png`, `android-settings.png`, `android-usage.png`, `android-clear-website-data-confirm.png`
    - No website content or account data. Page checks printed only true/false values and counts.
- **iOS evidence:** NOT RUN. It needs the owner and the iPhone (Expo Go). Steps:
  1. `npm run start:go`, then open the project in Expo Go.
  2. Check that the Watch, Usage and Settings tabs appear and that the home page loads.
  3. Set a limit and a blocked time, close Expo Go fully, reopen, and confirm both are kept.
  4. On Usage, check the status and today's figures.
  5. In Settings, "Website data" should say clearing is not available; no button should appear.
  6. Switch tabs while a video plays: it should pause, and Watch should keep its page.
  7. M1/M2 smoke: search, play a video, full screen, no visible Shorts.
- **Acceptance:**

| ID | Result | Evidence / note |
|---|---|---|
| W01 daily limit (settings and policy) | PASS for settings and policy; enforcement NOT RUN (M5) | Unit tests; Android Settings and Usage |
| W02 blocked periods | PASS for the editor and policy; enforcement NOT RUN (M5) | Unit tests incl. overnight, overlap, DST; Android editor and Usage |
| W03 usage accounting | Infrastructure PASS (repository, midnight split, idempotent checkpoints); tracking NOT RUN (M5) | Unit tests |
| W05 dashboard | PASS (persisted data, honest empty state) | Android Usage screenshot |
| W06 local preferences | PASS on Android (process death, recovery, clear with confirmation); iOS NOT RUN | Android relaunch; unit tests |
| Y04 clear site data | PASS on Android (dev build); iOS unavailable by design (documented) | Clearing test above |
| M1/M2 regression | PASS on Android; iOS NOT RUN | Above |

- **Known limitations:**
  - Nothing is tracked or enforced until M5; the screens say so.
  - Y04 works only in the Android dev build, and only where the Android System WebView supports `DELETE_BROWSING_DATA`. iOS and Expo Go show that it is unavailable.
  - The Y04 sign-out was verified by the removal of all cookies, on an emulator that was already signed out. No signed-in account was used.
  - Pausing on blur is a courtesy: if the page ignores it, audio could continue until M5 enforcement.
  - After a time-zone change, usage is assigned to days in the zone that applies at checkpoint time (M5).
  - Users can change their own local data (ADR-007); there is no tamper resistance.
- **Decisions required (system engineer):**
  1. Approve ADR-022 to ADR-027 in `05-decisions-and-risks.md`: schema changes, DST semantics, Y04 through a local Android module with no partial fallback, WebView lifecycle, node:sqlite tests, stepper time editor.
  2. Expo patch updates (expo 58.1.1, expo-router 58.0.34): upgrade at the start of M5 with a rebuild and regression run, or now?
  3. Gate: approve M4 with the iOS evidence to follow from the owner's Expo Go check, or wait for it?
  4. Y04 sign-out: should the owner sign in once on the emulator to confirm that the reset signs out a real session?
- **Recommended next step:** the owner-assisted iPhone check, then system engineer review of M4. M5 (tracking and enforcement) only after approval.


### 2026-12-02 — M3 Content/ad filtering (complete as a feasibility record — approved by system engineer 2026-12-02)

#### M3 completion report

- **Milestone:** M3, content and ad filtering. M3.1 (investigation) is done. M3.2–M3.4 (architecture, filter, toggle and filter tests) were not built: after the M3.1 review the owner decided against an ad filter and a toggle (ADR-020). M3.5 classification is below. No well-being work has started.
- **Commits:**
  - `deef191` M2 approval and M3 authorization recorded
  - this report, in a `docs:` commit (`docs: record content filtering feasibility`, the plan's name for this outcome)
- **Files changed:** documentation only, no app code or dependencies:
  - `docs/research/m3-ads-investigation.md` (new)
  - `docs/STATUS.md`
  - `docs/05-decisions-and-risks.md` (ADR-014 to ADR-020, risk register)
  - `docs/02-architecture.md` (status of the ad-filtering boundary)
  - `docs/research/m2-shorts-investigation.md` (one new Shorts surface)
- **Commands and results** (2026-12-02, app code unchanged since `bea5262`):
  - `npm run check`: exit 0. It runs lint, typecheck, Prettier check and 12 suites / 319 tests; coverage is 98.7% of statements.
  - `npm run doctor`: exit 0 (20/20).
- **What happened in M3.1:**
  - **Policy research** (sources and quotations in the investigation document):
    - YouTube's help text says "When you block YouTube ads, you violate YouTube's Terms of Service" and "If you continue to use ad blockers, we may block your video playback".
    - The Terms (effective 2023-12-15) forbid interfering with any part of the Service.
    - Google Play forbids apps that use a service in violation of its terms. Apple 5.2.2 requires permission under the service's terms.
    - So no ad-hiding rule is "compliant" in YouTube's view, which conflicts with CLAUDE.md's "compliant cosmetic rules". Per the plan ("Stop if protection or policy conflict occurs"), implementation was paused and the owner was asked.
  - **Live survey** (Android emulator, dev build, read-only DevTools probes, no titles, IDs or account data):
    - Signed in (EN), signed out (EN) and signed out (JA): 13 watch pages, 9 search loads and 70 home-feed swipes.
    - No display ad of any kind: no sponsored cards, sponsored results, companion content, banners or overlays.
    - One in-stream ad loaded on 1 of 13 watch pages (signed in) and did not play: content started within 3 s of the Play tap.
    - M1.2 had seen in-stream ads and a "Sponsored" companion earlier the same day, so ad serving varies.
  - **Owner decision (ADR-020):**
    - GooDTube is for development and single-user use, with no publishing.
    - The current build shows no ads, so it stays as it is: no ad filter, and no toggle while none is needed.
- **Android evidence:** the survey above, on emulator `Pixel_10_Pro_XL` (API 37, WebView 145) with the dev build at `deef191`. The Shorts filter `2026.12.02-2` stayed healthy throughout, with 0 visible Shorts links on every check, including a new signed-in home shelf (`ytm-rich-shelf-renderer`) that the existing rules already hide. The sign-out used the website's account switcher with the owner's permission, and the per-app locale was reset afterwards. One local screenshot was viewed to explain an empty watch page and deleted; nothing else was kept.
- **iOS evidence:** owner-reported, preliminary (Expo Go): "No ads seen" after browsing home, a search and 2–3 videos. The account state for this check was not recorded.
- **Acceptance (M3.5 classification; Y07 and A01):**

| Ad type | Observed (Android survey) | GooDTube filter |
|---|---|---|
| Sponsored feed cards | Not observed (EN and JA, signed in and out) | Unsupported (not built, ADR-020) |
| Sponsored search results | Not observed (9 search loads) | Unsupported (not built) |
| Companion ads | Empty `ytm-companion-slot` only; content seen in M1.2 | Unsupported (not built) |
| Promotional banners and overlays | Not observed | Unsupported (not built) |
| In-stream ads | 1 of 13 watch pages; it did not play | Unsupported by design (no skipping or blocking) |
| Creator-integrated sponsorships | Not measured (part of the video) | Unsupported by design (would need a third-party database) |

- **Gate status:**
  - Y07 / A01: the feasibility evaluation is done and the baseline is documented. Filtering is not implemented by owner decision, so there is no "enabled" mode to compare and no playback regression from filtering. The compliance check failed against YouTube's terms (recorded above).
  - Shorts protection (Y05, Y06): unchanged and active. The survey found no visible Shorts.
  - Playback restriction or anti-ad-block warning: none observed. GooDTube does not alter ads, so it should not trigger one. Recovery is the toolbar Reload.
- **Not done, and why:**
  - The authorized ad rule set, independent ad health, persisted toggle and minimal settings screen (M3.2, M3.3 and the requirement update) were not built, by owner decision.
  - The M3.4 enabled/disabled, CPU and DOM-overhead tests have no subject without a filter. No app code changed, so no new M1/M2 regression run was needed; the automated suite passes.
- **Known limitations:**
  - The survey is a small, single-day sample on one emulator. Ads may appear later or on other accounts and regions; then the website shows them unchanged.
  - iOS was observed by the owner only, not inspected.
  - The Apple guideline wording came from a summary of the page (the fetch was truncated). Google Play's webview spam wording came from a search summary.
  - The emulator is signed out until the owner signs in again.
- **Decisions required (system engineer):**
  1. **Accept ADR-020?** No ad filter and no toggle, superseding the M3 requirement update. The owner made this decision after the policy finding.
  2. **Gate.** Approve M3 as a feasibility record (`docs: record content filtering feasibility`), with Y07 recorded as "not implemented: policy conflict, owner decision"?
  3. **Future ads.** If ads appear later, treat ad filtering as a new owner request, using the design notes in the M3.1 document? Selectors must then come from live samples.
  4. **M4.** Should the planned `app_settings.approved_content_filter_enabled` column be dropped from the M4 schema, since there is no filter?
- **Recommended next step:** system engineer review of M3. On approval, M4 (persistence and well-being domain). No M4 work before then.


### 2026-12-02 — M2 Shorts-free browser (complete — approved by system engineer 2026-12-02)

#### M2 completion report

- **Milestone:** M2, the Shorts-free browser. Checkpoints M2.1–M2.7 are done. No M3 work has started, and nothing outside M2 scope was built: no ad filtering, well-being, background playback or UI redesign.
- **Commits:**
  - `bdcc193` M1 approval and M2 authorization recorded
  - `63057bd` M2.1 investigation of the live mobile website
  - `22776d8` M2.2–M2.5 layered Shorts filtering
  - `6a886dd` fix: page script installed before the root element exists (found on the device)
  - `b5cc5bc` fix: Shorts cards in the signed-in You page history row (found on the device)
  - `dc1a183`, `a3f63a3`, `503df77` runtime evidence
  - this report, in a `docs(status)` commit

  The plan suggested one commit (`feat: add layered Shorts filtering`); verified checkpoint commits were used instead, as in M1.
- **Files changed** (since `bdcc193`: 28 files, about +3100/−25):
  - New feature `src/features/filtering/`, independent of React except the hook and overlay:
    - `shorts/shortsUrl.ts`: URL classification, reusing the strict URL policy
    - `shorts/rules.ts`: selector registry, versioned (`2026.12.02-2`)
    - `script/pageScript.ts`, `script/buildFilterScript.ts`: script generation, DOM observation, SPA monitoring, click and route guard
    - `bridge/filterMessages.ts`: parser for untrusted page messages
    - `integration/recovery.ts`: blocked-navigation recovery
    - `integration/health.ts`: health checks
    - `integration/useShortsGuard.ts`: browser integration
    - `components/ShortsOverlays.tsx`
  - Browser integration: `useBrowserController.ts`, `BrowserScreen.tsx`, `YouTubeWebView.tsx`; `urlPolicy.ts` (comment only).
  - `src/shared/logging/devLog.ts`: development-only, sanitized logging.
  - Tests:
    - `tests/unit/filtering/`: 6 suites
    - `tests/fixtures/shortsMarkup.ts`: synthetic markup with invented IDs, no account data
    - `tests/support/pageHarness.ts`: runs the real page script in jsdom
    - WebView mocks in two existing suites
  - `package.json` and `package-lock.json`: dev-only `jsdom` 26.1.0 and `@types/jsdom` 21.1.7. No runtime dependency and no native change.
  - Docs: `docs/research/m2-shorts-investigation.md`, `docs/STATUS.md`, `docs/02-architecture.md`, `docs/05-decisions-and-risks.md`.
- **Commands and results** (2026-12-02, at `503df77`; later edits are documentation only):
  - `npm run check`: exit 0. It runs lint, typecheck, Prettier check and 12 suites / 319 tests. Coverage is 98.7% of statements overall and 100% for the filtering URL, rules, script, bridge and integration modules.
  - `npm run doctor`: exit 0 (20/20).
  - No native rebuild was needed: the M1 Android development build ran the M2 JavaScript through Metro.
- **Android evidence:**
  - Emulator `Pixel_10_Pro_XL` (API 37, WebView 145), development build, signed out (EN and JA) and signed in (EN). Details are in the sections below.
  - The evidence comes from the debug WebView's DevTools protocol (counts, paths without IDs, yes/no values), `adb` UI labels and activity state, and the app's sanitized development log. No screenshots are attached. One screenshot of the account switcher was viewed locally to locate the sign-out control; it was not kept as evidence.
- **iOS evidence (preliminary, Expo Go):** physical iPhone, iOS 26.7.3, Expo Go SDK 58. The owner performed the steps.
  - The owner reports a pass on all checklist steps, signed out and signed in:
    - Shorts absent on home, search, watch page and channel tabs
    - ordinary videos play, with full screen
    - back gesture, and background with resume
    - Subscriptions, History and a playlist
    - sign-out and sign-in again
    - no GooDTube degraded message
  - The development log confirms the iPhone ran the current code. After a fresh iOS bundle, one filter instance reported `ok=true`, rule version `2026.12.02-2` and `css=true` (the `:has()` stylesheet works on iOS). It hid 15 items over 196 batches; the slowest batch was 4 ms.
  - The log is attributed to the iPhone because the Android instance, asked to report at the same time, showed different counters.
  - The log covers one browsing session only. Expo Go likely stops sending logs after the app is backgrounded, so the later steps rest on the owner's report alone.
  - Direct Shorts URLs could not be tried on the iPhone, because the app has no address bar.
- **Acceptance** (M2 gate: Y05, Y06; test plan S01–S03):

| ID | Android (emulator, dev build) | iOS (iPhone, Expo Go, preliminary) | Notes |
|---|---|---|---|
| Y05 Shorts routes blocked | PASS. Blocked or recovered: direct `/shorts/<id>`, shared `www` link, case and encoded variants, channel `/@x/shorts`, card tap, Shorts tab, `pushState`/`replaceState`, back/forward, `window.open`, the website's own router with the page script disposed, and a busy JS thread (Android 250 ms fail-open). Signed in and signed out. | PRELIMINARY PASS (owner): no Shorts entry point reached from home, search, watch, channel, Subscriptions or History. Direct URLs UNTESTED. | iOS waits for the navigation decision with no timeout (fails closed, library source). A Short opened as `/watch?v=<id>` plays as an ordinary video (decision 2). |
| Y06 Shorts UI hidden | PASS signed out EN and JA (home, search, watch, channel), and signed in EN (home, Subscriptions, You, History, Playlists, Watch later, Liked, search, watch, channel). 0 visible on every surface and during scrolling. Flash probe: 0 visible frames (signed out). Ordinary videos visible and playable. | PRELIMINARY PASS (owner); filter health confirmed by the log. The iPhone's language was not recorded. | Signed-in JA UNTESTED (decision 4). Flash not measured on iOS. Unknown or changed markup remains a risk; the You-page card type was found this way and fixed. |
| S01 route tests | PASS (unit tests: deceptive URLs, false positives, encodings; runtime as Y05) | Unit tests only | — |
| S02 surfaces, dynamic content | PASS (infinite scroll, SPA transitions, reload, WebView remount, background and resume, sign-in and sign-out) | PRELIMINARY PASS (owner) | — |
| S03 failure behavior | PASS. Unit tests cover the degraded cover when no health report arrives within 6 s, a failed install retried, duplicate injection and newer-version replacement. Runtime: with the page script disposed, native detection still recovered. | Unit tests only | — |
| M1 regression | PASS: search, playback, full screen, hardware back, external-link prompt, sign-in, session persistence after cold restart, sign-out | PASS (owner) | — |
| Q01 privacy (logs) | PASS: the development log holds only `[shorts-filter]` and `[shorts-guard]` events with counts. No URLs, query strings, IDs, cookies, tokens or account data. Release builds log nothing. | Same log stream | — |

- **Performance:**
  - Android: about 0.7 ms per typical mutation batch, 3–4 ms worst, about 35 ms in total for a long scrolled home feed.
  - iPhone: 4 ms worst batch.
  - Batches are scheduled once per animation frame, and the page is never fully rescanned.
- **Native enforcement:** not needed, and none built. All enforcement uses WebView props and page script, so it also runs in Expo Go. Details are under "Native enforcement evaluation" below.
- **Known limitations:**
  - Unknown or changed website markup can show new Shorts surfaces until the rule set is updated. Rules are versioned and fixture-tested, but nothing updates them remotely (MVP is local-only).
  - Android: after a popup is vetoed, `onCreateWindow` keeps a temporary WebView alive (react-native-webview behavior, present since M1.3).
  - Android: on a busy JS thread the Shorts document starts loading. It is hidden at document start and recovered in under 1 s; one play attempt was paused before playing.
  - iOS evidence comes from Expo Go only, and Expo Go's log stream covers only part of the run.
  - At the start of this session, an iOS load from the development server logged "`RNCWebViewModule` could not be found". Later loads worked. The error was not reproduced, and its cause was not investigated.
  - Android development only: after a per-app locale change, Metro warns "app mounted a second time".
- **Decisions required:**
  1. **Document-start script and sign-in pages.** The platform runs the early script in every top-level document; it cannot be limited by host. The script exits immediately unless the page is a top-level HTTPS document on an allowed YouTube host. Re-injection after load happens only on YouTube pages. Tests show it changes nothing elsewhere. Is this acceptable under "never inject on login pages"? The alternative is a native, host-limited injection, which needs a development build and does not work in Expo Go.
  2. **`/watch?v=<Short ID>`.** Treated as an ordinary watch page. Blocking it would need a per-video lookup, not a route rule. Shorts links and cards are removed, so normal navigation does not reach it. Accept?
  3. **Android popup WebView leak** (library). Accept for now, or patch the library (development build only)?
  4. **Signed-in Japanese.** Accept signed-out JA plus signed-in EN, or have the owner temporarily switch the test account's YouTube language for one run?
  5. **Gate.** Approve M2 with iOS evidence labeled preliminary (Expo Go)?
- **Recommended next step:** system engineer review of M2. On approval, start M3 (content/ad filter feasibility) with the scope review the plan requires. No M3 work before then.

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
- Sign-in, session persistence and sign-out: see the signed-in section below.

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
