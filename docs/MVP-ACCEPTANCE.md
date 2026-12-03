# MVP acceptance record

State at the end of M6 (2026-12-03, commit recorded in `docs/STATUS.md`). Approved by the system engineer on 2026-12-03 with the documented acceptance limitations; the pending Android and iOS tests below stay open. This record is for the system engineer and the owner. It lists each acceptance criterion of `docs/01-requirements.md` by platform. A criterion counts as passed only where runtime evidence exists for that platform. BLOCKED and NOT RUN are never counted as passed.

## Verdict
- **Android: implementation complete, conditionally acceptable.** Every P0 and P1 criterion has passed on the Android emulator (`Pixel_10_Pro_XL`, Android 17, Android System WebView 145), in the development build and, for the M6.6 checks, the standalone build. Open items:
  - The signed-in re-run after the M6 changes is NOT RUN, because the owner deferred the run. It covers Japanese Shorts surfaces while signed in, sign-in kept across restarts, and clearing a signed-in session.
  - No physical Android phone was used.
- **iOS: NOT RUN.** There has been no iPhone test since M2, by owner decision. Earlier iOS evidence is preliminary (Expo Go). Native iOS acceptance needs an Apple Developer membership, which is not approved.
- **Cross-platform MVP: not accepted.** It stays open until the mandatory items of `docs/IOS-TEST-CHECKLIST.md` have passed.

## Criteria

| ID | Criterion (short) | Android | iOS | Evidence |
|---|---|---|---|---|
| Y01 | Official mobile website: home, search, watch page, channel | PASS | PRELIMINARY PASS (Expo Go, M1) | M1; M6.4 regression; Codex release smoke test |
| Y02 | Playback, seek, full screen; audio stops when blocked | PASS (Wi-Fi only; no cellular on the emulator) | NOT RUN (I-15, I-18, I-19; native N-02) | M5 enforcement; M6.3 audit (`dumpsys audio`); M6.6 |
| Y03 | Back, home, reload, external links, offline and errors | PASS | PRELIMINARY PASS (M1); popups I-08 NOT RUN | M1; M6.1 (`e84964a`, `5d7a696`); M6.4 network loss |
| Y04 | Website sign-in, MFA, persistence, sign-out and clearing site data | PASS (M1 sign-in and persistence, M5 signed-in clearing); M6 re-run NOT RUN | PRELIMINARY PASS for sign-in (Expo Go, M1); clearing unavailable on iOS (ADR-024) | STATUS M1 and M5 reports; M6.6 signed-out clearing (Codex) |
| Y05 | Shorts routes blocked | PASS | PRELIMINARY PASS (M2); direct URLs I-10 NOT RUN | M2; M6.4 (direct routes, SPA, clicks) |
| Y06 | Shorts UI hidden, EN and JA, ordinary videos kept | PASS signed out (EN, JA); signed-in JA NOT RUN | PRELIMINARY PASS (M2, EN) | M2; M6.4; rule set `2026.12.03-1` (`befb5f8`) |
| Y07 | Ad/content filtering feasibility | Not implemented (owner decision, ADR-020) | — | M3 |
| W01 | Daily limit 1–1440 min, reset at midnight | PASS (development and standalone builds) | NOT RUN | M5; M6.4 midnight; M6.6 |
| W02 | Blocked times, overnight, overlaps, exact boundaries | PASS | NOT RUN | M5; M6.4 (simulated clock) |
| W03 | Foreground Watch time only, never twice | PASS within the documented bounds | NOT RUN | M5; M6.2 audit |
| W04 | Gate before mount and during use; unmount; reason and next time | PASS | NOT RUN | M5; M6.3; M6.4; M6.6 |
| W05 | Dashboard from stored data | PASS | NOT RUN | M4, M5; M6.4; M6.5 |
| W06 | Settings survive restart; clearing; storage failure fails closed | PASS (storage hang: unit only) | NOT RUN | M4, M5; M6.1 (`31fafcc`, `0610899`) |
| Q01 | Privacy and security | PASS | NOT RUN (sign-in isolation I-06) | M6.3 audit; M6.6 release logs |
| Q02 | Native UX, accessibility, themes, safe areas | PASS | NOT RUN | M6.5 review |
| Q03 | Maintainability and reproducible builds | PASS | — | Clean clone with `npm ci` and `npm run check`; Expo Doctor; standalone build (`README.md`) |

The Expo Go items and the native items for iOS are listed with steps and expected outcomes in `docs/IOS-TEST-CHECKLIST.md`.

## Limits that apply to the passed criteria
They are listed in `docs/KNOWN-LIMITATIONS.md`. The main ones:
- Usage is accurate to within one checkpoint interval (about 5 s) under normal operation. A JavaScript stall of more than 30 s is not counted. A stall of up to 30 s at the moment the app leaves the foreground can be counted.
- The Android app-switcher overview and the notification shade do not pause the app, so time counts while they are open.
- Shorts filtering depends on the website's current markup. Shorts routes stay blocked by URL. A `/watch` link to a Short plays (ADR-015).
- The standalone build is a test build: it has a placeholder identifier and the public template debug key (ADR-044).

## Decisions
Decided by the system engineer on 2026-12-03:
1. The M6 proposals ADR-032 to ADR-041 are accepted.
2. The 30 s gap rule is kept (ADR-042).
3. The Android app-switcher overview is accepted for the MVP (ADR-043).

Still open:
4. Owner: the final application identifier and the signing method, before final signing. The test signing and the placeholder identifier stay until then (ADR-044).
5. Owner: a time for the signed-in Android re-run and for `docs/IOS-TEST-CHECKLIST.md`.
