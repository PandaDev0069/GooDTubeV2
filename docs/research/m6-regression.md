# M6.4 and M6.5 — Android regression and UI review

Emulator `Pixel_10_Pro_XL` (Android 17, API 37, user build), Android System WebView 145, 1344×2992 px at 480 dpi (3 px per dp), development build `com.placeholder.goodtube` with Metro, signed out unless stated. Evidence levels as in `m6-audit.md`: **runtime** (observed on the emulator), **simulated** (a condition forced through DevTools or device settings that the live site or normal use does not produce on demand), **unit** (Jest). Logs and probes record hosts, counts and booleans only, never URLs with queries, cookies or account data. WebView screenshots stay outside the repository.

## M6.4 Android regression (signed out)

| Case (matrix) | Procedure | Result | Evidence |
|---|---|---|---|
| Manual clock forward into a blocked time (W02, W07) | Automatic time off, clock set before a 16:00 boundary, then forward | Clock change detected in 1.1 s; blocked 150 ms after 16:00, "Today at 17:10"; no usage added for the jump | runtime (simulated clock) |
| Overlapping and adjacent blocked times (W03) | Two windows meeting and overlapping across 16:00–17:10 | Stayed blocked across the junction; allowed 9 ms after 17:10 at the home page, nothing playing | runtime (simulated clock) |
| Clock set back into and out of a blocked time (W02) | Clock set back inside a window, then automatic time on | Blocked after 4.06 s; allowed 1.5 s after the real time returned | runtime (simulated clock) |
| Device time-zone change (W04) | London → Tokyo with the app open | **Defect:** ignored until the app restarted (the JavaScript engine keeps its start zone). Fixed in `16d0793`; applies within 5 s | runtime, unit |
| Midnight split (W04) | Session across 00:00 | Split exactly between the two local days | runtime (simulated clock), unit |
| Network loss during playback (B02) | Wi-Fi and mobile data off while a video played | Played the buffer (about 20 s) and stalled; no crash. Reload offline shows the app's error view; Try again recovers after the network returns | runtime |
| Offline cold start (B02) | Start with no network | App error view with Try again and Go to home page | runtime |
| Kill and reopen during playback (W06) | `am force-stop` while counting | 0.77 s of usage lost; reopened normally | runtime |
| Start and resume while blocked (W07) | Start the app, and resume it, inside a blocked time | No WebView is created; the blocked screen shows | runtime |
| Concurrent reasons (W07) | Daily limit reached plus an overnight window | "Available again: Tomorrow at 07:00" (limit until midnight, then the window) | runtime |
| Shorts, English and Japanese, all signed-out surfaces (S01, S02) | Home, search, watch page, channel, bottom navigation, direct routes, SPA navigation | 0 visible Shorts items; routes vetoed with the notice; clicks on Shorts links cancelled; pushState to `/shorts` recovered | runtime |
| Built-in Shorts tab when tab data does not load (S02, S03) | Seen after a network drop during a load; reproduced by blocking only the website's tab request (`/youtubei/v1/guide`) | **Defect:** the website's built-in tab `.pivot-bar-item-tab.shorts` stayed visible (rule set `2026.12.02-2`). Fixed in `befb5f8` (rule set `2026.12.03-1`): hidden; Home and Library visible; ordinary tab bar unchanged | runtime, simulated, unit |
| Dashboard and history (W05, W08) | Totals against the database, zero days, clearing with Cancel and confirm | Pass | runtime |
| Long playback and resources | 6 min continuous playback | One renderer process, one page target. App PSS 369 → 373 MB, renderer RSS 300 → 319 MB (development build) | runtime |
| Logs (Q01) | App log during the runs | App logs contain no URLs, queries or account data. In development builds Chromium logs page console messages with source URLs; release builds do not forward them (checked in M6.6) | runtime |

Restored after the runs: automatic time and time zone (Asia/Tokyo), app language, font scale 1.0, light mode, automatic rotation, network on, the baseline settings (limit off at 5 min, one weekday window 22:00–07:00).

Not yet run (need the owner, planned with the M6.6 standalone build): signed-in Japanese Shorts surfaces, login persistence across restarts, and clearing a signed-in session.

## M6.5 UI and usability review

Checked on the emulator in portrait and landscape, light and dark, at font scale 1.0 and 2.0: Watch, Usage, Settings, the schedule editor, the blocked screen, the app error view and loading states. Accessibility labels were read from the accessibility tree (`uiautomator dump --compressed`); touch targets were measured from the bounds of every clickable or checkable native element.

| Finding | Change | Commit |
|---|---|---|
| The library's own error page and a page covered by a native view stayed reachable by screen readers | Hidden from accessibility while covered | `da99899` |
| Landscape: text on Usage, Settings and the editor started under the camera cutout (left inset 53 dp; content at 20 dp) | Screens keep clear of the side insets, and of the bottom inset where no tab bar is shown; content now starts at 73 dp | `5525e42` |
| Blocked-time switches were announced as "… on, switch, off"; the editor showed "On" beside a switch that could be off | Labels "Use <period>" and "Use this blocked time" | `a1a0fe2` |
| Minutes field: an invalid value (0, 1441, letters) left Save greyed out with no reason; the message appeared only through the keyboard's Done key | Save is available after any edit and explains the accepted range | `668b80a` |
| Week chart: 40 s of use filled a whole bar; "Today" wrapped to "Tod/ay" at font scale 2.0 | Scale at least one hour; labels on one line | `8d6774b` |
| Touch targets below 48 dp: switches 46.7×27, blocked-time rows 37.7, toolbar 47.7, Save 35×44, chips and time steps 44, minutes field 43.7 | All at least 48 dp; a scan of all five screens finds none smaller | `6d7b601` |

Checked without change:
- Validation (runtime): in the schedule editor, start equal to end shows "Start and end must differ. For a whole day, use the daily limit instead." and no weekday shows "Choose at least one day."; the limit field rejects 0, 1441 and letters with "Enter a whole number of minutes from 1 to 1440." Nothing is stored in either case.
- The blocked screen and the error view keep clear of the cutout and stay readable and scrollable at font scale 2.0 in landscape.
- Dark mode: no light edges around the new safe-area padding. The off-state switch track has low contrast on dark cards (platform default); the thumb stays visible.
- In landscape the tab bar and the toolbar are hidden to leave the height to the video (M4 design). Android Back returns from Usage or Settings to Watch; rotating to portrait shows the tabs. Recorded in `docs/KNOWN-LIMITATIONS.md`.
- A font size or language change relaunches the Android activity and the app opens on Watch; an open editor and its unsaved changes are not restored. Recorded in `docs/KNOWN-LIMITATIONS.md`.
