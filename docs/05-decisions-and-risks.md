# Architecture decisions and risk register

## Baseline decisions (proposed by system engineer)
- ADR-001: Expo + React Native + TypeScript, Windows-first. Reason: shared native shell and rapid preview; cloud iOS build removes local Xcode requirement. Tradeoff: custom platform filtering may require development build/config plugin. No local iOS simulator on Windows.
- ADR-002: official website via WebView, no API/OAuth integration or custom server. Reason: preserve site functionality and reduce infrastructure. Tradeoff: website changes and login restrictions outside our control.
- ADR-003: local SQLite canonical storage, small UI state store. Reason: atomic daily counters and recurring schedules; no sync. Tradeoff: local reset/clock changes can evade controls.
- ADR-004: layered Shorts filtering (navigation + DOM), always on with no user toggle (confirmed 2026-12-02); fail closed for known route/filter failures. Reason: native route guard survives some DOM changes. Tradeoff: unknown Shorts cannot always be classified; overblocking ordinary videos is unacceptable.
- ADR-005: local, approved, separable content filtering; no service-control circumvention. Reason: reliability, security and compliance. Tradeoff: requested full ad blocking may be unavailable.
- ADR-006: foreground browser access time, not actual video play duration. Reason: captures distraction including browsing, simple platform-neutral accounting. No background playback in MVP. Owner can revise later.
- ADR-007: editable schedules/limits with no PIN; recurring weekday windows; local calendar day. Reason: self-control product, not parental security. Tradeoff: users can change limits themselves.
- ADR-008: staged implementation with explicit cross-platform gates and Git commits. No claim of an app-store-ready app until separate compliance review.

## Decisions from the M1 review (system engineer, 2026-12-02)
- ADR-009: keep the react-native-webview architecture; website sign-in in the WebView works on Android (dev build) and iPhone (Expo Go, preliminary).
- ADR-010: URL parsing uses a strict, fail-closed canonical HTTPS parser instead of a WHATWG polyfill (provisional). Differential tests against WHATWG `URL` stay as regression tests. Revisit if the WebView reports non-canonical URLs that must be allowed.
- ADR-011: Y04 "clear site data" moves to M4 together with W06; no cookie-management dependency until then.
- ADR-012: background playback enforcement (pause or unmount on background) is M5 scope; until then, pausing depends on website behavior (Premium accounts may keep playing).
- ADR-013: Expo Go remains the preliminary iOS verification path; native-build iOS behavior stays unverified until a paid Apple Developer membership is approved.

## Decisions from the M2 review (system engineer, 2026-12-02)
- ADR-014: the filter script runs at document start in every top-level document, because the platforms cannot limit it by host. It exits at its first statements unless the document is a top-level HTTPS document on an approved YouTube host. On sign-in and other pages it makes no DOM change, registers no event and collects no data. Accepted.
- ADR-015: a regular `/watch?v=<id>` URL is an ordinary watch page even when the video is a Short. Blocking it would need a per-video lookup. Accepted as a documented MVP limitation; Shorts links and cards are removed, so normal navigation does not reach this form.
- ADR-016: the Android popup WebView leak (react-native-webview keeps a temporary WebView after a vetoed `onCreateWindow`) is investigated in M6, or earlier if it causes security or stability problems.
- ADR-017: signed-in Japanese testing and direct Shorts URL testing on iOS move to M6. Expo Go runtime evidence on iOS is accepted as preliminary (see ADR-013).
- ADR-018: Shorts filtering stays permanently enabled, with no user toggle (confirms ADR-004). It runs in every ad-filter mode.

## Decisions from the M3 authorization (system engineer and owner, 2026-12-02)
- ADR-019: ad filtering is optional and user-controlled, with an ON/OFF toggle in a minimal settings interface (moved into the full settings screen in M4). The preference is stored locally and applied immediately where possible; turning it off restores normal website behavior; switching never resets the sign-in session. Ad rules are separate from Shorts rules and versioned independently. An ad-filter failure must never disable Shorts protection.
- ADR-020 (owner, 2026-12-02, after the M3.1 review; supersedes the implementation part of ADR-019; **accepted by the system engineer 2026-12-02**): no ad filter and no ad-filter toggle are built.
  - The M3.1 survey found no display ads on the tested surfaces, and one in-stream ad that did not play (`docs/research/m3-ads-investigation.md`).
  - YouTube's help text says blocking its ads violates its Terms.
  - The owner states that GooDTube is for development and single-user use with no publishing, and keeps the website as it is.
  - If ads appear later, ad filtering is a new owner request; the design notes in the M3.1 document apply.

## Decisions from the M3 review (system engineer, 2026-12-02)
- ADR-021: M3 is approved as a completed feasibility investigation. Y07 is recorded as "not implemented by owner decision following the policy investigation". The `approved_content_filter_enabled` column is removed from the planned database schema. The investigation document is kept for future development. Shorts filtering remains permanently enabled (ADR-018).

## Proposals from M4 (implementation, 2026-12-03; awaiting system engineer review)
- ADR-022: schema version 1 differs from the proposed schema. There is no `theme` column (the app follows the system theme; a later migration can add it), and no `approved_content_filter_enabled` column (ADR-021). Blocked periods use database-assigned integer IDs instead of text IDs. `usage_sessions` was added so that a retried checkpoint is never counted twice. Tables are `STRICT` with `CHECK` constraints; migrations use `PRAGMA user_version`; a database from a newer app version is refused, not repaired.
- ADR-023: daylight-saving semantics. Each occurrence of a blocked period becomes a real-time interval from the first instant the clock shows its start to the first instant it shows its end. A start inside a skipped hour begins at the transition. On the long day the repeated hour is not blocked a second time. A period lying entirely inside a skipped hour does not occur that day. Usage is real elapsed time split at local midnights.
- ADR-024: Y04 website data reset uses a local Expo module (`modules/site-data`, Android only) that calls AndroidX `WebStorageCompat.deleteBrowsingData`, offered only where `WebViewFeature.DELETE_BROWSING_DATA` is supported. The older platform calls left Cache Storage behind when measured, so there is no fallback to them. iOS and Expo Go show that clearing is unavailable and how to sign out on the website; the iOS implementation (`WKWebsiteDataStore`) waits for a native iOS build (ADR-013). No cookie values are read.
- ADR-025: WebView lifecycle. Watch stays mounted behind the Usage and Settings tabs and the blocked time editor. Leaving Watch pauses page media with a fixed script on approved hosts (courtesy only). The back handler is active only while Watch is focused. In M5, blocking replaces `BrowserScreen` with a native blocked screen, which unmounts the WebView; the page script is never part of enforcement.
- ADR-026: tests run repositories against Node's built-in `node:sqlite` (a real SQLite engine) instead of mocking expo-sqlite, and the time zone and DST cases against IANA zones through `Intl`. Device behavior of expo-sqlite is covered by the Android and iPhone checks.
- ADR-027: blocked times are edited with hour and 5-minute stepper buttons instead of a native time picker, which avoids a new native dependency and works the same in Expo Go. A picker can replace it later without changing the domain.

## Risks
| Risk | Severity | Mitigation / fallback |
|---|---|---|
| Google embedded sign-in rejection | Critical | M1 real-device spike. Google disallows OAuth in embedded user agents. Website sign-in is not guaranteed; system browser session may be separate. Do not spoof, copy cookies, or assume OAuth solves WebView session. If blocked, choose guest-only revised scope, external browser mode with reduced app control, or redesign only with owner approval. |
| YouTube site changes | High | Versioned local rules, fixtures, SPA tests, filter status and maintenance workflow. No promise of zero Shorts forever. |
| Ad removal unsupported or conflicting with terms | High | M3.1 (2026-12-02): YouTube help says blocking its ads violates its Terms; Google Play and Apple tie apps to the service's terms. Owner decision ADR-020: no ad filter. The website is shown unchanged apart from Shorts filtering. |
| Distribution of a WebView app of a third-party website | High | Google Play's spam policy forbids a webview of a website without the owner's permission; Apple 4.2 and 5.2.2 apply. Owner: no publishing (2026-12-02). Revisit before any distribution. |
| Apple/Google store review | High | Private development first. Verify minimum functionality, third-party content/service terms, privacy disclosure and current Play rules before distribution. Native wellbeing adds independent functionality but does not guarantee approval. |
| No iOS device/signing | High | Use EAS dev build and physical device; owner handles account/device setup. Record untested status. |
| Media/fullscreen platform divergence | High | Real devices, separate adapter only where needed, no background audio/PiP bypass. |
| Time tracking loss on process death | Medium | Periodic atomic checkpoints; document bounded normal-case loss and local clock tampering. |
| Incomplete website data reset | Medium | M4: only `deleteBrowsingData` is used, after a feature check; the older calls left Cache Storage behind. Verified with sentinel cookie, localStorage, IndexedDB and Cache Storage entries on the emulator. Unavailable platforms say so instead of clearing partially. |
| WebView security/credential exposure | High | Official HTTPS, strict origin policy, no credential capture/copy, no auth injection or sensitive logs. |
| SPA route races | High | Native guard plus bounded DOM/SPA monitoring, block known route and recover last allowed; test visible flash and regressions. |
| Android navigation decision timeout | High | react-native-webview 14.0.1 allows a top-level load when the JS decision takes over 250 ms. Shorts enforcement must also detect and recover after navigation (M2), not only veto it. |

## Official references (reviewed 2026-12-02 for planning; verify again at implementation)
- Expo environment: https://docs.expo.dev/get-started/set-up-your-environment/
- Expo WebView: https://docs.expo.dev/versions/latest/sdk/webview/
- WebView guide/reference: https://github.com/react-native-webview/react-native-webview/blob/master/docs/Guide.md and https://github.com/react-native-webview/react-native-webview/blob/master/docs/Reference.md
- iOS cloud device builds: https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/
- Expo development builds: https://docs.expo.dev/develop/development-builds/introduction/
- SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
- Testing: https://docs.expo.dev/develop/unit-testing/
- Google OAuth policies: https://developers.google.com/identity/protocols/oauth2/policies
- Google auth best practices: https://developers.google.com/identity/protocols/oauth2/resources/best-practices
- YouTube service terms (Japan region): https://www.youtube.jp/t/terms
- Apple review guidelines: https://developer.apple.com/app-store/review/guidelines/

These references establish constraints, not that this design has been tested or approved for distribution. YouTube API developer policies are not the architecture basis because no API is planned; general service terms still matter. Confirm applicable regional terms and Play policies before distribution. No legal determination is made here.
