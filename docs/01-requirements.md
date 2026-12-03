# Product requirements — MVP

## Vision
Give the user normal YouTube viewing with fewer distractions and user-configured time limits. The product is a native React Native application with an embedded official website, not a native recreation of YouTube data. Android and iPhone are equal targets; Windows is the primary development environment. No server and no API keys.

## Priority and acceptance
| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| Y01 | P0 | Load official mobile YouTube website | HTTPS home loads on Android and iPhone; search, standard watch page and channel open without a crash. |
| Y02 | P0 | Normal video playback | User can play/pause, seek, adjust via website controls, enter and exit full screen; audio stops when access is blocked. Test Wi-Fi and cellular if available. |
| Y03 | P0 | Browser navigation | Native back, home, reload, safe external-link handling, offline and HTTP-error recovery; hardware back works on Android and gesture/header on iOS. |
| Y04 | P0 | Website login | User can sign in through the official website when permitted, complete MFA and see subscriptions; session survives app restart; sign out and clear site data work. If Google refuses WebView login, mark blocked rather than bypass or silently replace with OAuth. |
| Y05 | P0 | Shorts routes blocked | Direct URL, homepage, search, subscriptions, channel tab, in-page SPA navigation, shared link and back navigation cannot intentionally enter a known Shorts route. |
| Y06 | P0 | Shorts UI hidden | No visible Shorts shelf, known Shorts card, navigation tab or Shorts recommendation on the tested surfaces in EN and JA. Ordinary videos remain playable. Unknown or changed markup is a documented limitation; never promise perfect identification. |
| Y07 | P0 feasibility | Custom ad/content filtering | Evaluate permitted platform capabilities and content rules, measure visible ad reduction and playback regressions using a documented baseline. Full in-stream removal is not an acceptance claim. If compliance or feasibility fails, owner must approve scope revision before release. **Status (approved 2026-12-02): not implemented, by owner decision after the policy investigation (ADR-020). No ad filter and no ad-filter toggle.** |
| W01 | P1 | Daily limit | User may enable/disable and choose 1–1440 minutes; remaining time shown, browser inaccessible at exhaustion, reset on next local day. Default disabled. |
| W02 | P1 | Multiple blocked windows | Create/edit/delete/enable windows, select weekdays; support overnight windows, overlap and adjacent ranges. Block exactly at start, allow at end unless another restriction applies. |
| W03 | P1 | Usage tracking | Count foreground access to browser screen, not video watch time; pause on background/settings/dashboard/blocked screen; aggregate daily totals locally; never count twice. |
| W04 | P1 | Enforcement | Gate before WebView mount and during active usage; on block unmount browser to stop audio, save usage, show reason and next eligible time when calculable. Re-evaluate on resume, clock boundaries and settings edits. |
| W05 | P1 | Dashboard | Today used, configured limit, remaining minutes, last 7 days usage, schedule summary. No video titles or watch history recorded. |
| W06 | P1 | Local preferences | Settings survive process death and restart; clear all local data with confirmation; report storage failure without opening an unrestricted browser. |
| Q01 | P0 | Privacy/security | No custom login form, token handling, cookie export, untrusted bridge execution, arbitrary URL browser or sensitive logs. |
| Q02 | P0 | Native UX | Responsive phone layouts, accessible text/buttons, loading and offline states, light/dark theme, full-screen transitions and platform safe areas. |
| Q03 | P0 | Maintainability | Documented rule versions, test fixtures, strict TypeScript, lint/tests, reproducible builds and milestone commits. |

P0 = browser-first; P1 = required second-stage well-being. Y07 was evaluated in M3 and closed as "not implemented: policy conflict, owner decision" (ADR-020, approved by the system engineer 2026-12-02); the investigation is kept in `docs/research/m3-ads-investigation.md` for any later request.

Y04 "clear site data" (M4, 2026-12-03, ADR-024; awaiting review): implemented on Android development builds whose WebView supports complete browsing data deletion, and verified on the emulator. On iOS (Expo Go) the Settings screen says clearing is unavailable and explains how to sign out on the website; it does not offer a partial reset. Signing out through the website remains available on both platforms.

W01–W06 status (M5, 2026-12-03; awaiting system engineer review): usage tracking (W03) and enforcement (W04) are implemented, together with the blocked screen and the live dashboard (W05). Verified on Android (emulator, development build); the iPhone check (Expo Go) is pending. Foreground time is defined as time while GooDTube is the active app, the Watch tab is focused, access is allowed and the WebView exists; it includes browsing, searching, loading and full screen, and excludes the background, a locked screen, the Usage, Settings and editor screens, blocked periods, and the loading and storage-error screens. Details and measurements are in STATUS.md (M5 report) and ADR-028 to ADR-031.

Status at the end of M6 (2026-12-03, approved by the system engineer with the documented acceptance limitations; details in `docs/MVP-ACCEPTANCE.md`):
- Android (one emulator, development and standalone builds): Y01–Y03, Y05, Y06 (signed out, English and Japanese), W01–W06, Q01–Q03 pass. Y04 passed in M1 and M5 (signed-in session, persistence, clearing); the signed-in M6 re-run of Y04 and of Y06 in Japanese was deferred by the owner and is NOT RUN.
- iOS: NOT RUN since M2 (owner decision); earlier evidence is preliminary (Expo Go). The cross-platform MVP is not fully accepted until `docs/IOS-TEST-CHECKLIST.md` has passed.
- Y07: not implemented (ADR-020).

## Screens
- Watch: persistent WebView while allowed. Since M7.2 (system engineer authorization, 2026-12-03) there are no native Back, Home or Reload buttons: back is hardware back or the iOS edge swipe, the website's logo leads home, and the tab bar (Watch, Usage, Settings) gives settings access. Website handles search, subscriptions, channel views and playback. Keep branding distinct from official YouTube.
- Dashboard: usage today, daily limit, remaining time, seven-day chart, upcoming restrictions. Native UI, no website dependency.
- Settings: daily limit, schedule list/editor, Shorts filtering status (always on, no toggle; no ad-filter toggle, ADR-020), theme/system default, site data reset, app data reset, privacy and version information.
- Blocked: reason (schedule, daily limit or storage unavailable), remaining time or next eligible time, access to settings/dashboard; no active website playback.
- Error: offline/load failure, unsupported sign-in, filter degraded; retry or return home. External browser fallback is clearly outside app controls.

## Scope exclusions
Background playback, PiP as a bypass, video download, alternate video backends, API-driven native feed, scraping at scale, subscription sync, parental PIN, tamper resistance, device-wide controls, cross-device sync, monetization, app store publication guarantee. Native website features such as comments or account pages are not independently rebuilt. No daily limit or blocked hours applied to Safari/Chrome or the official YouTube app.

## Default choices requiring owner review
Use system locale/time zone, automatic light/dark theme, seven-day dashboard, weekday-selectable recurring blocks, editable limits without a PIN, local-only data. Default all well-being limits off; Shorts filtering always on; no ad/content filtering (ADR-020). No user account for GooDTube itself. Use official `https://www.youtube.com/` or `https://m.youtube.com/` based on device behavior; regional alternatives require an explicitly verified allowlist entry, not arbitrary domains.
