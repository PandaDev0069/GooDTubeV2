# System architecture

## Stack and boundaries
Expo-managed React Native + TypeScript strict, Expo Router, react-native-webview (WKWebView on iOS, Android System WebView on Android), expo-sqlite, Zustand for ephemeral shared UI state only, Jest/jest-expo and React Native Testing Library, Maestro for native flows where supported. Expo dev client and EAS for iOS cloud builds from Windows. Prefer built-in primitives over a large UI kit. No Redux, server, API client or web browser extension required. Validate versions during M0 rather than inventing a version combination. Expo Go is a preliminary smoke tool; native build is authoritative. React Native web preview can render mock shell only; it cannot establish native WebView behavior.

## Suggested repository tree
```text
GooDTube/
  CLAUDE.md
  README.md
  docs/
  app/                         # Expo Router routes, thin composition
    _layout.tsx
    (tabs)/
      _layout.tsx
      index.tsx                # watch
      dashboard.tsx
      settings.tsx
    schedule-editor.tsx
  src/
    features/
      browser/
        components/YouTubeWebView.tsx
        components/BrowserToolbar.tsx
        navigation/urlPolicy.ts
        navigation/navigationController.ts
        bridge/messageSchema.ts
        session/sessionService.ts
        hooks/useBrowserController.ts
      filtering/                 # M2: independent of React components (approved 2026-12-02)
        shorts/                  # URL classification, versioned rules, selector registry
        script/                  # page script generation, DOM/SPA observation
        integration/             # browser hooks, recovery, health status
        content/                 # M3 only, separate from Shorts
      wellbeing/
        domain/types.ts
        domain/schedulePolicy.ts
        domain/usagePolicy.ts
        domain/accessPolicy.ts
        services/usageTracker.ts
        services/accessController.ts
        repositories/settingsRepository.ts
        repositories/usageRepository.ts
        components/BlockedScreen.tsx
      dashboard/
      settings/
    platform/
      clock.ts
      lifecycle.ts
      webviewSession.ios.ts
      webviewSession.android.ts
    storage/
      database.ts
      migrations/
    shared/
      components/
      theme/
      logging/
  tests/
    unit/
    integration/
    fixtures/                  # synthetic/local HTML; no account data
  .maestro/
  .github/workflows/ci.yml
  app.config.ts
  eas.json
  package.json
  package-lock.json
  tsconfig.json
```
Adjust to actual Expo template conventions; record path changes. No native ios/android folders committed unless a documented reason requires prebuild/native modules. Prefer config plugins for reproducible native configuration.

## Data flow
```text
User -> native router -> access controller -> WebView mount gate
                         |                   |
                         |                   +-> official YouTube HTTPS
                         |                   +-> URL policy / filtering scripts
                         |                   <- validated status messages
                         +-> SQLite settings + usage
AppState / clock / settings events -> access controller -> allow / block / unmount
```
The browser never grants itself access. Native policy uses persisted data and local clock. Store hydration precedes first WebView mount. Components consume a discriminated union `AccessDecision = {allowed:true} | {allowed:false; reason:'schedule'|'limit'|'storage'; nextAllowedAt?:number}`. On simultaneous reasons, show both in UI or use schedule first and calculate next eligible time using both constraints. Do not guess next eligibility if no finite date is known.

## Browser subsystem
Use a single persistent WebView instance on the Watch route while access is granted. Define ordinary navigation, blocked Shorts, supported website auth transitions, external user-confirmed browser links, and deny states. Parse URLs with a strict, fail-closed parser that accepts only the canonical HTTPS form the WebView reports (provisionally approved 2026-12-02 instead of a WHATWG polyfill, because React Native's `URL` is regex based; differential tests against WHATWG `URL` are kept as regression tests). Allow only HTTPS, exact documented hosts, and intended navigation; reject lookalike domains, credentials in URLs, file/data/javascript schemes and unapproved popups. Explicitly separate top-level navigation policy from subresource loading: blocking YouTube's CDN indiscriminately breaks playback. Auth host transitions only through documented website flows where supported; do not inject scripts there. Account sign-in fallback opens system browser on explicit user request, not an invisible browser or session bridge. External browser login does not guarantee WebView session transfer. Test persistent WebView storage without reading authentication cookies; provide supported session reset with platform APIs (deferred to M4 with W06; no cookie-management dependency until approved). Verify all cookies/site data targeted by reset; don't promise deletion of external browser data. No incognito for default persistent browsing.

`BrowserController` tracks URL, canGoBack, loading, error and filter status; use native navigation callbacks and SPA observation, not just initial page load. Handle new windows, hardware back, renderer process termination, retries and full screen on both platforms. Avoid automatic redirects that loop. No forced desktop user agent, credential interception, private endpoints or download handling. Browser error screen must not display raw sensitive query strings.

## Shorts filtering
Shorts filtering is always on; there is no user-facing toggle (system engineer, 2026-12-02). Layer 1: native policy rejects confirmed `/shorts` and `/shorts/<id>` navigation on approved hosts, including safe decoded canonical path variants. Do not rely on arbitrary substring matching. Layer 2: idempotent cosmetic rules on known Shorts shelves/cards/tabs and links, not ordinary video duration or localized text alone. Layer 3: monitor dynamic DOM changes and SPA navigation with bounded, debounced MutationObserver; restore last allowed page or stop navigation on known Shorts routes; avoid full DOM scans on every mutation. Install only on verified YouTube content pages, never auth. Use fixture tests for desktop/mobile markup variants, localization, late inserts, duplicate injection, mixed shelves, and route transitions. Rule engine is versioned and independently replaceable. Never access media manifests or intercept auth. Filter statuses: initializing / active (rules installed, not guarantee of completeness) / degraded / unsupported. If filter installation fails or confirmed Shorts access cannot be prevented, block affected browsing and display recovery. Unknown classification cannot prove that every Short is removed; log only sanitized diagnostic counts. No remote script updates.

## Ad/content filtering boundary
Status (2026-12-02, ADR-020, approved by the system engineer): not implemented, and no ad-filter setting exists; the planned `approved_content_filter_enabled` column was removed from the schema. The M3.1 survey found no display ads on the tested surfaces. YouTube's help text says blocking its ads violates its Terms, and the owner decided to show the website unchanged apart from Shorts filtering. Design notes for a later request are in `docs/research/m3-ads-investigation.md`. The text below remains the boundary for any future work.

Separate from Shorts rules. Start with a capability spike, recording what platform-supported content filtering and user-controlled cosmetic rules can do without breaking the website. Keep rules local, typed, versioned and reversible independently of Shorts. No DRM manipulation, anti-adblock evasion, spoofing, media manifest rewrites, private APIs or automatic ad-skipping mechanisms that circumvent service controls. In-stream ad removal is not guaranteed and may not be permissible. Do not develop or ship beyond the approved policy scope. If the requested ad experience cannot be achieved, mark Y07 blocked and propose an owner decision; Premium playback via ordinary website may be an alternative if supported. Preserve playback and do not alter billing.

## Persistence
SQLite is canonical for local configuration and usage. Use transactions, schema versioning, prepared statements and migration tests. No account identifiers or URLs stored. Proposed schema:
```sql
CREATE TABLE app_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  daily_limit_enabled INTEGER NOT NULL DEFAULT 0 CHECK(daily_limit_enabled IN (0,1)),
  daily_limit_minutes INTEGER NOT NULL DEFAULT 60 CHECK(daily_limit_minutes BETWEEN 1 AND 1440),
  theme TEXT NOT NULL DEFAULT 'system' CHECK(theme IN ('system','light','dark'))
);
CREATE TABLE blocked_windows (
  id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
  weekday_mask INTEGER NOT NULL CHECK(weekday_mask BETWEEN 1 AND 127),
  start_minute INTEGER NOT NULL CHECK(start_minute BETWEEN 0 AND 1439),
  end_minute INTEGER NOT NULL CHECK(end_minute BETWEEN 0 AND 1439),
  CHECK(start_minute <> end_minute)
);
CREATE TABLE daily_usage (
  local_date TEXT PRIMARY KEY,
  used_ms INTEGER NOT NULL CHECK(used_ms >= 0)
);
```
Weekday mask bit 0 = Monday through bit 6 = Sunday. Local date ISO YYYY-MM-DD; midnight is minute 0. Equal start/end rejected (not ambiguous all-day rule). Represent all-day restriction as a future explicit feature or use full daily restriction through daily limits; do not approximate 24h silently. `UsageRepository.addDelta(date, deltaMs)` atomic upsert; never overwrite newer totals with stale snapshots. Keep canonical time in milliseconds. For reset, transactionally clear settings and usage; separately offer site reset and explain failure if browser data reset unsupported. Avoid silent destructive migration.

## Well-being policy
Pure schedule functions take local weekday/time and windows. Same-day windows [start,end); overnight applies on selected start day after start and following day before end. Union of enabled windows; adjacent intervals contiguous. Use a timezone-aware date calculation, not fixed 24h UTC offsets. For DST, use actual local wall time for schedule matches, actual elapsed time for usage. Midnight splits usage; do not add an entire spanning interval to one day. On clock/time-zone change recompute access; acknowledge users can evade local limits by changing device clock or data.

Track only when app is active, Watch is focused, browser access is granted and WebView is present. Foreground reading/search/loading counts intentionally; settings/dashboard/background/blocked screen do not. Use monotonic elapsed time via an injected Clock; local wall clock determines day and schedule. Flush every ~5 seconds (configurable), and on blur/background/unmount/limit/boundary. Check access using persisted + pending usage every second and at exact scheduled boundaries; flush before opening a new session. Serialize tracker operations; protect against duplicate start/stop and asynchronous lifecycle races. Use generation tokens for stale async work. If process dies unexpectedly, up to checkpoint interval may be lost; record measured behavior, no claims of tamper resistance. If database unavailable fail closed for browser; settings/help remain usable. Re-evaluate whenever settings change, app resumes, midnight crosses, navigation changes, or a timer fires. Stop and unmount WebView at restriction; verify no lingering audio. No background usage or playback in MVP. Do not enable native background audio or PiP bypasses.

## Security and observability
Validate bridge events from unknown JSON via explicit schema and size limits, allowed event names and fields; verify associated WebView generation and current approved page; bridge status cannot authorize access or execute native commands. Never render arbitrary HTML from messages. Use sanitized development logs only (event category, rule version, errors, durations), no cookie values, credentials, titles, URL queries or personal identifiers. No analytics SDKs or remote config. Native builds use only required permissions. HTTPS errors are not ignored. Keep UI responsive with bounded DOM processing and asynchronous DB operations. Prefer local metrics and synthetic tests over account-based automated tests.
