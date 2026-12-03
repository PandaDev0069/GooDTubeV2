# M7.0 — Native UI audit for design review

State of the native UI at `bbdcfa3` (end of M6), captured on 2026-12-03 for the system engineer and the product owner. No application code was changed in M7.0.

## Capture conditions
- Emulator `Pixel_10_Pro_XL`, Android 17 (API 37), Android System WebView 145, 1344×2992 px at 480 dpi (3 px per dp; the window is 448×997 dp).
- Standalone release build (`com.placeholder.goodtube`, not debuggable), the build installed in M6.6. No Metro.
- Website signed out. No account, sign-in page, cookie or URL is shown. Font scale 1.0, English.
- Real recorded usage: 2 h 17 min today from the M6 test runs.
- Temporary changes, all restored afterwards:
  - a blocked time 17:00–07:00 on weekdays, deleted again;
  - the daily limit switched on at the stored 5 min, switched off again;
  - dark mode, landscape and airplane mode, all switched back.
- After the run the settings are as before: limit off at 5 min, one weekday period 22:00–07:00, light mode, automatic rotation, network on.

## Screenshots
Native screens are in `docs/evidence/m7/`. Following the M6 rule, screenshots that show the website stay outside the repository. The full set of 34 files, website frames included, is in `C:\dev\GooDTubeV2-review\m7-screenshots\` on the development PC, for the owner to attach to the review.

| # | Requested | Files | In repo |
|---|---|---|---|
| 1 | Watch screen | `01-watch-home-light.png`, `01-watch-home-dark.png`, `01-watch-video-light.png` | no (website) |
| 2 | Browser toolbar and bottom navigation | `02-toolbar-tabbar-light.png`, `02-toolbar-tabbar-dark.png` (cropped from #1) | no (website) |
| 3 | Usage with recorded usage | `03-usage-light-top.png`, `03-usage-light-bottom.png`, `03-usage-limit-on-light.png` (limit on, progress bar), `03-usage-dark.png` | yes |
| 4 | Settings | `04-settings-light-1.png`, `04-settings-light-2.png`, `04-settings-dark-1.png` | yes |
| 5 | Add/edit blocked time | `05-add-schedule-light.png`, `05-add-schedule-overlap-light.png` (overlap notice), `05-edit-schedule-light-1.png`, `05-edit-schedule-dark.png`, `05-delete-confirm-dark.png` | yes |
| 6 | Daily-limit blocked screen | `06-blocked-limit-light.png`, `06-blocked-limit-dark.png` | yes |
| 7 | Schedule-blocked screen | `07-blocked-schedule-light.png`, `07-blocked-schedule-dark.png` | yes |
| 8 | Loading and error | `08-splash-light.png`, `08-splash-dark.png`, `08-loading-initial-light.png`, `08-loading-initial-dark.png`, `08-loading-first-paint-flash-dark.png` (no), `08-error-offline-light.png`, `08-error-offline-dark.png`, `08-error-offline-coldstart-light.png` | yes, except the flash frame |
| 9 | Light and dark | the `-light` and `-dark` files above | — |
| 10 | Landscape and full screen | `10-landscape-watch-video-light.png`, `10-fullscreen-landscape.png` (no); `10-landscape-usage-light.png`, `10-landscape-settings-light.png`, `10-landscape-editor-light.png` (yes) | partly |

Not captured, and why:
- "Checking viewing limits": shown for less than one screenshot interval at start-up.
- The storage error screens ("Watch is unavailable", "Settings unavailable"): they need a storage fault, which the release build cannot inject. A development build with a forced fault can produce them if the design review needs them.
- The Shorts covers and notice: the release build has no way to type a `/shorts` URL; they were reviewed in M2 and M6.4.
- Font scale 2.0: reviewed in M6.5, not repeated here.

Loading sequence (from 20 frames taken back to back at a cold start): template splash, then a small spinner on a blank page for about 1 s, then the page renders progressively. In dark mode a white band appears for one frame at the top of the page while it paints (`08-loading-first-paint-flash-dark.png`). The cause was not investigated (no code change in M7.0).

## Navigation configuration
- Root (`src/app/_layout.tsx`): `SafeAreaProvider` → `ThemeProvider` (React Navigation `DefaultTheme`/`DarkTheme` by system scheme) → `WellbeingProvider` → `Stack` with no headers.
  - `(tabs)`: the three sections.
  - `schedule-editor`: a pushed stack screen with a header ("Add blocked time" or "Edit blocked time", back arrow).
  - `StatusBar style="auto"`.
- Tabs (`src/app/(tabs)/_layout.tsx`): `expo-router/js-tabs` (JavaScript bottom tabs).
  - Watch (`index`, no header), Usage and Settings (navigator header with the title).
  - `lazy`; screens stay mounted after the first visit, so the WebView is never remounted by a tab switch.
  - `backBehavior: 'firstRoute'`: Android Back on Usage or Settings returns to Watch.
  - Labels only: `tabBarIconStyle: { display: 'none' }`, `tabBarLabelPosition: 'beside-icon'`, labels 15 dp, weight 600.
  - Active tint `accent`, inactive `textSecondary`, background `background`, top border `surface`.
  - Hidden in landscape (`display: 'none'`).
- Watch (`src/app/(tabs)/index.tsx`): `WatchGate` renders either `BrowserScreen` (website plus toolbar) or `BlockedScreen`. The access coordinator decides; the UI does not.
- `+not-found.tsx` redirects every unknown app link to Watch.
- Out of scope for M7 by the constraints: the gate, the WebView lifecycle (mounted behind the other tabs, unmounted when blocked or in the background), and the back handler, which is active only while Watch is focused. A redesign must keep all three.

## Theme and colors
`src/shared/theme/colors.ts`, read through `usePalette()` (system scheme only, no in-app theme switch; ADR-022).

| Token | Light | Dark | Used for |
|---|---|---|---|
| `background` | `#ffffff` | `#000000` | Screens, toolbar, tab bar, unselected weekday chips, time steps, minutes field |
| `surface` | `#F0F0F3` | `#212225` | Section cards, secondary button, toolbar and tab-bar top border |
| `text` | `#000000` | `#ffffff` | Primary text, Shorts notice background |
| `textSecondary` | `#60646C` | `#B0B4BA` | Labels, footers, section titles, inactive tabs |
| `accent` | `#0B6BCB` | `#5EB1FF` | Text buttons, active tab, toolbar, progress, chart bars, selected chips |
| `onAccent` | `#ffffff` | `#000000` | Text on filled accent buttons and chips |
| `danger` | `#CE2C31` | `#FF9592` | Destructive actions, errors |

Outside the palette:
- `Switch` has no `trackColor` or `thumbColor`, so Android draws its default teal, unrelated to `accent`.
- The splash background is `#208AEF` and the adaptive icon background `#E6F4FE` (`app.config.ts`). Both, and the images, are still the Expo template's.
- Navigator header and tab colors come from React Navigation's default themes, partly overridden in the tab layout.

Contrast (WCAG, computed from the tokens):

| Pair | Light | Dark |
|---|---|---|
| `textSecondary` on `surface` | 5.22 | 7.64 |
| `accent` on `surface` | 4.64 | 6.98 |
| `danger` on `surface` | 4.58 | 7.55 |
| `onAccent` on `accent` | 5.28 | 9.21 |
| Disabled toolbar Back (accent at 35 % opacity) | 1.68 | 1.90 |
| Disabled Save (accent at 40 % on `surface`) | 1.76 | — |
| Card edge (`surface` on `background`) | 1.14 | — |
| Unselected weekday chip edge (`background` on `surface`) | 1.14 | 1.32 |

All text meets 4.5:1. Disabled controls are exempt from WCAG, but at under 2:1 they are close to invisible. The weekday chip boundary is well below the 3:1 non-text guideline, so selected and unselected chips are told apart by fill only.

## Typography and spacing
There is no type or spacing scale; values are set per component. System font (Roboto on Android); no custom fonts.
- Font sizes in use (dp, count of declarations): 11 (1), 12 (1), 13 (3), 14 (3), 15 (10), 16 (6), 17 (5), 18 (2), 22 (3), 26 (1). Ten sizes.
- Weights: 600 in 16 places; 400, 500 and 700 once each. Line height is set in 3 places only.
- Roles as used today:
  - section title: 13/600 uppercase, `textSecondary`;
  - body: 15/21;
  - footer: 13;
  - row label: 16;
  - metric value: 17/600;
  - text button: 16/500;
  - blocked-screen title: 26/700;
  - countdown and error title: 22/600;
  - state title: 18/600;
  - chart labels: 11–12.
  - Navigator header titles are the library default.
- Spacing values (padding, margin, gap): 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32. Mostly multiples of 4, plus 6, 10 and 14.
- Layout conventions:
  - screens use 16 dp side margins;
  - cards have 16 dp inner padding and 12 dp radius;
  - there are 24 dp between sections;
  - 32 dp of bottom padding is left in scroll views.
- Radii: 3, 4, 8, 12, 24 (pills).
- Touch targets: at least 48 dp everywhere (ADR-041). Two 44 dp `minHeight`s remain on non-interactive metric rows.

## Reusable component inventory

| Component | File | Purpose | Reuse |
|---|---|---|---|
| `Section` | `src/shared/components/ui.tsx` | Uppercase title, `surface` card, optional footer | Usage, Settings, editor, blocked screen, website-data section |
| `BodyText` | same | 15/21 text, optional secondary color | Same screens |
| `ActionButton` | same | Full-width text button (48 dp), destructive and busy states, accessibility state | Settings, editor, blocked screen, storage error |
| `StateMessage` | same | Centered spinner, title, message, child actions | Loading and storage-error states, "not found" in the editor |
| `ScreenSafeArea` | `src/shared/components/ScreenSafeArea.tsx` | Side and bottom insets below a header | Usage, Settings, editor routes |
| `useIsLandscape` | `src/shared/layout/useIsLandscape.ts` | Orientation | Tabs, toolbar, safe areas |
| `usePalette` | `src/shared/theme/usePalette.ts` | Palette for the system scheme | All native UI |
| `BrowserToolbar` | `src/features/browser/components/` | Back, Home, Reload text buttons (48 dp) | Watch only |
| `BrowserErrorView` | same | Error title, message, filled "Try again" and "Go to home page" | Watch only |
| `ProgressBar`, `InitialLoadOverlay` | same (`LoadIndicators.tsx`) | 2 dp page progress; first-load spinner | Watch only |
| `SiteDataSection` | same | Website data clearing | Settings |
| `ShortsOverlays` (`Cover`, `Message`, pill `ActionButton`, `Notice`) | `src/features/filtering/components/` | Shorts recovery, degraded state, toast-like notice | Watch only |
| `BlockedScreen` (+ local `Metric`) | `src/features/wellbeing/components/` | Blocked reason, countdown, today, options | Watch only |
| `StorageErrorView` | same | Storage failure with retry and reset | Usage, Settings, editor |
| `UsageScreen` (+ local `Metric`, bar chart) | `src/features/dashboard/components/` | Dashboard | Usage |
| `SettingsScreen` (daily limit, blocked times, usage data sections) | `src/features/settings/components/` | Settings | Settings |
| `ScheduleEditorScreen`, `TimeField` (`StepButton`) | same | Days, time steppers, status, overlaps, actions | Editor |

Duplication and gaps found:
- `Metric` is defined twice, identically (`BlockedScreen.tsx`, `UsageScreen.tsx`).
- There are three button styles with separate code:
  - the text-row `ActionButton` (shared);
  - filled rectangles in `BrowserErrorView`;
  - a filled pill `ActionButton` in `ShortsOverlays`.
  - There is no shared filled or primary button.
- There are three full-screen message layouts: `StateMessage` (centered), `BrowserErrorView` (left-aligned) and the Shorts `Cover` (centered).
- Status and error messages under settings rows are styled inline in three places: `SettingsScreen` twice and `SiteDataSection` once.
- Missing tokens: a separator or border color (`surface` is reused), a disabled color (opacity is used instead), switch colors, and success or warning colors.

## Icon dependencies
- None is installed. The app has no icons: the tab bar hides its icon slot, and the toolbar and every action are text. `expo-font` is present only as a dependency of `expo`. `@expo/vector-icons`, `expo-symbols`, `react-native-svg` and `expo-image` are not installed.
- The only icons on screen are the navigator's back arrow in the editor header and the website's own icons.
- Options for the design review (each needs approval before installation; versions to be checked with `npx expo install` against SDK 58 at that time):
  1. **`@expo/vector-icons`.** Expo's icon font package, which includes Material and Ionicons sets; it loads fonts through `expo-font`. The smallest change, and works in Expo Go.
  2. **`react-native-svg` with a few hand-picked SVG icons** (or an SVG icon set). Sharper control, but a native dependency, so a rebuild is needed.
  3. **`expo-symbols`.** Platform symbols, mainly SF Symbols on iOS. Android coverage needs checking for SDK 58 before it is considered.
  4. **No dependency:** a handful of local PNG or vector assets rendered with `Image`. No new package, but no theming of icon color without tinting and more manual work.
- Recommendation for the review: option 1, limited to about ten glyphs (tabs, toolbar, blocked reasons, add, delete).

## Visual inconsistencies and usability problems
Numbered for reference in the design review. Severity is the auditor's estimate: **H** confuses or hides function, **M** visible inconsistency, **L** polish.

### Watch, toolbar and navigation
1. **H — Three stacked bars below the website.** The website's own bottom navigation (Home, You), the native toolbar (Back, Home, Reload) and the tab bar (Watch, Usage, Settings) take about 204 dp of the 997 dp window (`02-toolbar-tabbar-*.png`). The toolbar and the tab bar have the same text-only, accent-colored style, so actions and navigation cannot be told apart.
2. **H — "Home" means two things on the same screen.** The website's Home tab opens the feed; the toolbar's Home recreates the WebView at the home page and clears the page history.
3. **M — The disabled Back button is nearly invisible** (1.68:1 light, 1.90:1 dark).
4. **M — The toolbar stays active over native covers.** It remains usable while the error view or a Shorts cover is shown. Reload then duplicates "Try again", and Home duplicates "Go to home page".
5. **M — Theme seam between the app and the website.** The website's watch page is dark even in light mode, while the status bar area, toolbar and tab bar are white (`01-watch-video-light.png`). In landscape, white safe-area bands frame the dark page at the top, on the left and at the bottom (`10-landscape-watch-video-light.png`). In dark mode the app's `#000000` toolbar and status bar sit next to the website's `#0F0F0F` (sampled from the screenshots).
6. **M — White flash in dark mode.** A white band appears for one frame during the first paint in dark mode.
7. **M — No navigation in landscape.** The tab bar and the toolbar are hidden, so Usage and Settings cannot be reached without rotating, and only Android Back navigates the page. This is a documented M4 design choice (`docs/KNOWN-LIMITATIONS.md`); the design review may keep it.
8. **L — The tab bar has labels only.** Labels are 15 dp with weight 600; the only active-state cue is color.

### Blocked screens
9. **M — No header, unlike the other tab screens.** The blocked screen has a 26 dp title instead of the navigator header that Usage and Settings use, so the Watch tab changes layout style when it is blocked.
10. **M — Reasons are generic.** "A blocked period is active." does not name the period. When a daily limit is followed by a blocked time, the screen says "The daily limit is reached." but "Available again: Tomorrow at 07:00", without saying that a blocked time follows midnight (`06-blocked-limit-light.png`).
11. **L — Limit and schedule blocks look the same,** apart from one sentence. There is no icon or color.
12. **L — "View usage" and "Open settings" repeat the tab bar.** The lower half of the screen is empty.

### Usage
13. **M — Status has no visual state.** "Watch is available" and "Watch is blocked" use the same card and text style.
14. **M — Empty days look like data.** Days with 0 min draw a 2 dp accent bar (`minHeight: 2`).
15. **L — Mixed duration formats:** "2 h 17 min" in the metrics, "2h17m" and "0m" in the chart. The chart has no scale or axis.
16. **L — Restriction rows look like buttons.** The upcoming restriction rows are plain 15 dp text in a card, the same as tappable rows elsewhere.

### Settings and editor
17. **M — Switches use the platform teal,** not the accent. The off state has low contrast on dark cards (noted in M6.5).
18. **M — Flat action hierarchy in the editor.** "Save changes" (or "Add blocked time"), "Cancel" and "Delete blocked time" are three text rows in one card at the bottom. The primary action is not emphasized, Cancel repeats the header back arrow, and Delete sits directly under Save.
19. **M — The time controls are dense.** Each time has four buttons ("−1 h", "+1 h", "−5", "+5"), eight in total. "−5" and "+5" have no unit on screen (the spoken labels do), and the field label "Start" is smaller than its value.
20. **M — Unselected weekday chips (Sat, Sun) have no visible edge** on the light card (1.14:1).
21. **M — The minutes field is a white box with no border or unit.** Its "Save" is a pale text button while disabled (1.76:1).
22. **L — The "Filtering" and "About" cards look like settings.** They show information only, in the same card style.
23. **L — Confirmations use the platform's older alert style** (uppercase CANCEL and DELETE), unlike the rest of the app. This is platform-native and acceptable; listed for awareness.

### Loading, error, branding
24. **M — The error view is left-aligned,** while the other full-screen states are centered. Its buttons are filled, which no other screen uses.
25. **M — The start-up spinner is alone on an empty page.** It is the large platform spinner in the accent color, with no text or app identity (`08-loading-initial-*.png`).
26. **L — Template branding.** The splash (blue `#208AEF` with the Expo template mark, also in dark mode) and the adaptive icon are still the Expo template's. App branding is an owner decision; it is not required for M7.

### Code-level (affects implementation, not the screenshots)
27. **L — No tokens for type or spacing, and duplicated components.** See "Duplication and gaps found". A small shared set would cover the M7 changes: type roles, a spacing scale, primary and secondary buttons, a list row, a status badge and an icon wrapper.

## What a redesign must keep
From the M7 constraints and the accepted ADRs:
- The website is unchanged apart from Shorts filtering.
- Shorts filtering and its covers stay as they are.
- Tracking, enforcement, sign-in and the database are untouched.
- The WebView stays mounted behind the other tabs (ADR-025) and is unmounted when blocked or in the background (ADR-030).
- Touch targets stay at least 48 dp, with accessible labels.
- Native screens keep the side and bottom insets (ADR-041).
- Light and dark themes follow the system.
- There is no override on the blocked screen (ADR-031).
- No new UI dependency without approval.

## Questions for the design review
1. Should the native toolbar stay as a separate bar? Alternatives are icons in one combined bottom bar, or a small floating control. Should toolbar Home be renamed or dropped (problems 1–2)?
2. Should the tab bar get icons, and from which source (see "Icon dependencies")?
3. Should native chrome follow the website's dark watch page, or always follow the system theme (problem 5)?
4. Should landscape keep the full-height video without navigation (problem 7)?
5. Should the blocked screen get a header, a reason icon, and a line for the following restriction (problems 9–11)?
6. Should switches and the minutes field take the accent and explicit borders (problems 17, 20, 21)?
7. Should the editor time steppers stay (ADR-027), or should a native time picker be approved as a dependency (problem 19)?
