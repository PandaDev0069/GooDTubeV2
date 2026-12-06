# iPhone test checklist (M1–M7)

For the product owner, on a personal iPhone. Covers the open iPhone checks from M1 through M7. Each item has steps and an expected outcome. Record each item as PASS, FAIL, BLOCKED or NOT RUN, with a short note. Do not record account names, email addresses, video titles, search terms or screenshots that show them.

## Two levels of iOS evidence

- **Preliminary (Expo Go).** The app runs inside Expo Go from the development server. This checks website behaviour, Shorts filtering, settings, tracking and enforcement in iOS WebKit. It cannot prove the behaviour of a native GooDTube build: Expo Go has its own bundle identifier, URL scheme and app capabilities (Expo Go may declare background audio), and native modules of this project are not included.
- **Native iOS acceptance.** It needs a GooDTube development build signed for the iPhone (EAS build, Apple Developer membership). Membership is not approved (decision of 2026-12-03), so native iOS acceptance stays **NOT RUN**. The items marked "native" below can only pass there. Since 2026-12-07, an unsigned Release IPA from GitHub Actions, signed and sideloaded by the owner (ADR-054, N-05), is the native build available. The owner reports it works on their iPhone; record each N-item separately when run on it.

Until the native items pass, the cross-platform MVP is not fully accepted (`docs/MVP-ACCEPTANCE.md`).

## Before you start

1. On the Windows PC, in the project folder: `npm ci` (once), then `npm run start:go`. Keep the terminal open.
2. iPhone and PC on the same Wi-Fi. Open Expo Go (SDK 58) on the iPhone, then scan the QR code or open `exp://<PC LAN IP>:8081`.
3. Note the iOS version, the Expo Go version, the device language and whether you are signed in on the website.
4. Use short limits only for testing, and restore your own settings at the end (see "After testing").
5. You type any Google password or code yourself. Nobody else needs it, and it is never written down.

## Checklist

| ID | Area (milestone) | Steps | Expected outcome |
|---|---|---|---|
| I-01 | Launch (M1) | Open the app. | The Watch tab shows the YouTube mobile website within a few seconds. Tabs: Watch, Usage, Settings. No error screen. |
| I-02 | Playback (M1) | Search for any ordinary video, play it, seek, rotate to landscape, enter and leave full screen. Swipe in from the left edge to go back; tap the YouTube logo. In landscape, open Usage and Settings. | Plays with sound; seeking, rotation and full screen work. There is no Back, Home or Reload button (M7.2). The edge swipe goes back and the logo leads home. In landscape the tab bar hides over the video and shows on Usage and Settings. Nothing gets stuck. |
| I-03 | Offline (M1) | Turn on Airplane mode, close Expo Go completely and open the project again. Turn Airplane mode off, tap Try again. | A clear offline error with Try again; after reconnecting the page loads. |
| I-04 | Sign-in (M1, Y04) | On the website: You → Sign in. Sign in with your own account (and a second step if asked). | Sign-in completes inside the app; your subscriptions are shown. If Google refuses the sign-in, record the message shown (without personal data) as BLOCKED. |
| I-05 | Login persistence (M1) | Close Expo Go completely (swipe it away), open it again and open the project. | Still signed in. |
| I-06 | Sign-in kept through the background (M6.3) | Sign out, start signing in again, and at the password or code step switch to another app for 10–20 s, then return. | The sign-in page is exactly where you left it (not restarted). Do not complete it if you do not want to; Back returns to YouTube. |
| I-07 | External links (M1, M6.1) | Open a video description with a link to another site. Tap it, choose **Cancel**. Tap the same link again. | "Open in your browser?" appears **both** times; Cancel keeps you on the same page. Open opens Safari. |
| I-08 | New-window links (M6.1) | Tap a link that opens in a new window (for example in a channel's About links). | Same as I-07: the prompt for other sites; YouTube links open in the same page; no blank or stuck page. |
| I-09 | Shorts on all surfaces (M2) | Browse Home, search results, a channel page, Subscriptions (signed in), the video page's related list and the You page. | No Shorts shelf, Shorts tab or Shorts card anywhere. Ordinary videos, including short ones, are still shown. |
| I-10 | Direct Shorts URL (M2) | In the website's search box, paste a link of the form `https://www.youtube.com/shorts/<id>` (any public Short) and search. Open any Shorts link you can reach. | The Short never plays. A notice "Shorts aren't available in GooDTube" appears and you stay on, or return to, an ordinary page. |
| I-11 | Signed-in Japanese (M2) | Set the YouTube website language to Japanese (or the iPhone language), signed in, and repeat I-09 briefly. | No Shorts surfaces in Japanese either. Restore the language afterwards. |
| I-12 | Settings persistence (M4) | Settings: turn on the daily limit at 30 min; add a blocked time (any day, any time later today). Close Expo Go completely, reopen. | Both settings are kept exactly. |
| I-13 | Usage statistics (M4, M5) | Watch for 2 minutes, then open Usage. | Today's usage grew by about 2 min; the seven-day history and the upcoming blocked time are shown. Time spent on Usage and Settings does not count. |
| I-14 | Daily limit (M5) | Settings: daily limit 1 min (or "used today + 1 min"). Return to Watch and play a video. | At the limit the video and its sound stop, the browser disappears, and "Watch is blocked" shows the reason and the next permitted time. Usage and Settings stay usable. No snooze or override exists. |
| I-15 | Full-screen enforcement (M5) | Repeat I-14 while the video is in full screen. | Full screen ends and the blocked screen appears; no sound continues. |
| I-16 | Blocked period start (M5) | Add a blocked time starting 2–3 minutes from now, ending 2–3 minutes later. Play a video and wait. | At the start time the browser is removed and the blocked screen appears. |
| I-17 | Automatic unlocking (M5) | Stay on the blocked screen until the blocked time ends. | Watch returns by itself, at the home page, with nothing playing. |
| I-18 | Background audio (M5, M6.3) | Play a video with sound. Press the Home button or swipe home. Wait 60 s. Open Control Center and look at the Now Playing area. | Sound stops within about a second and does not return; Now Playing shows nothing playing from GooDTube or Expo Go. Do not rely on silence alone: check Now Playing. |
| I-19 | Screen lock (M5, M6.3) | Play a video with sound and lock the iPhone. Wait 60 s, look at the lock screen. Unlock. | Sound stops; no playback controls on the lock screen keep it going. After unlocking the page reopens paused and plays only when you tap it. Usage did not grow while locked. |
| I-20 | Interruptions (M6.3) | While playing: open Control Center, then the app switcher, then pull down Notification Center; return each time. | No sound continues while the app is not in front; nothing counts while interrupted; returning works without an error. |
| I-21 | Return from the background (M6.1) | Play a video, go home for 10 s, return. | The same video page reopens and stays paused (no muted autoplay) until you tap it. |
| I-22 | Restart recovery (M5) | Watch for 1 minute, then close Expo Go completely. Reopen and check Usage. | That minute is kept (at most about 5 s lost); nothing is stuck on "Checking viewing limits". |
| I-23 | Website data clearing (M4) | Settings → Website data. | The section says clearing is not available here (it needs the Android development build). Nothing claims that data was cleared. Signing out works on the website (You → Switch account → Sign out). |
| I-24 | Appearance and accessibility (M6.5) | Switch Light/Dark mode; set a large text size (Settings → Display & Brightness → Text Size); try VoiceOver on the tabs and Settings. | Text stays readable and nothing is cut off or overlaps (the tab bar grows with the text size); VoiceOver reads the tabs by their labels, not their icons; controls have spoken names; the layout respects the notch and the home indicator. |
| I-26 | Blocked-time wheel picker (M7.4) | Set the iPhone to 12-hour time (Settings → General → Date & Time → 24-Hour Time off). Settings → Add blocked time → tap Start. Drag the Hour wheel slowly and stop with your finger still, then lift. Flick the Minute wheel hard and tap Done at once. Open End, change it, tap Cancel; open it again. Rotate to landscape with the dialog open. Repeat once with the largest text size and once with VoiceOver (swipe up or down on Hour and Minute). Close with the VoiceOver escape gesture (two-finger Z). Add, then reopen the blocked time. Restore 24-hour time, text size and VoiceOver. | Both wheels always show 00–23 and 00–59 (never AM/PM); a wheel rests centred on one value. Done after a flick stores the value where the wheel stopped, not the value before. Cancel and the escape gesture keep the earlier time, and reopening starts from it. In landscape and at the largest text, Cancel and Done stay visible (fewer neighbouring values are shown). VoiceOver reads "Hour, 22, adjustable" and changes the value by one per swipe; focus starts in the dialog and returns to the Start or End row. After Add, the list and the reopened wheels show the exact time. Remove the test blocked time afterwards. |
| I-25 | Time-zone change (M6.2) | Have a blocked time that covers the current time in another time zone (for example weekdays 22:00–07:00, then choose a zone where it is night now). Settings → General → Date & Time: turn off Set Automatically and choose that zone. Return to the app on Watch and wait 10 s. Choose your own zone again and turn Set Automatically back on. | Within about 5 s of returning, Watch is blocked and the times shown are in the chosen zone. After restoring your zone, Watch returns within about 5 s. If either only happens after closing and reopening the app, record FAIL. |
| I-27 | Editor header and switches (ADR-051) | From GooDTube Settings, open Add blocked time and then Edit blocked time for an existing period. Check the back button and Days row immediately on entry. Toggle the draft's “Use this blocked time” switch and cancel the edit. Check the daily-limit and saved-period switches in Settings. Repeat in light and dark mode and with larger text. | The back button uses Settings when space permits and returns there. The Days row is visible and tappable below the header on entry, and the editor scrolls to its actions. The switches show a blue on-track and the standard iOS off appearance without a grey rectangle underneath. |
| I-28 | Open App button (ADR-052) | Open a regular video. Tap a suggested video, then swipe back. Play, pause, seek, enter and leave full screen. Tap Search and the ⋮ menu. Tap the YouTube logo. Open the You tab. | No "Open App" button in the top bar of any video page, also after moving between videos. The logo, Search, ⋮, playback and full screen work. The logo leads Home, Home shows no Shorts and you stay signed in. |

### Native iOS acceptance (development build; NOT RUN until approved)

| ID | Steps | Expected outcome |
|---|---|---|
| N-01 | Install a GooDTube development build (EAS) and repeat I-01 to I-28. | Same outcomes as in Expo Go. |
| N-02 | I-18 and I-19 in the native build. | No background audio: the native build declares no background audio mode. |
| N-03 | Open `goodtube://` and `goodtube://watch?v=x` links from Notes. | The app opens on the gated Watch tab; unknown paths lead to Watch, never around a block. |
| N-04 | Website data clearing on iOS (if built for iOS). | Either it clears (and says so only after it did) or it says that it is not available. |
| N-05 | Sign and sideload the unsigned Release IPA from GitHub Actions (README, ADR-054). Check the SHA-256 first. Look at the home-screen icon, then launch the app with no PC or development server running. | It installs, and the home-screen icon is the GooDTube emblem with the wordmark, with iOS rounded corners. The app opens to Watch without Metro. Then run N-01 to N-04 on this build; it is a Release build, not a development build, so record which build each result came from. |

## After testing

- Restore your daily limit and blocked times, and remove the test blocked times.
- Restore the website and iPhone language if you changed them.
- In the terminal, stop the development server with Ctrl+C.

## Results

Copy this table into the report (`docs/STATUS.md`) or send it to the system engineer.

| ID | Result | Note (no personal data) |
|---|---|---|
| I-01 | | |
| … | | |

Environment: iPhone model, iOS version, Expo Go version, network, language, signed in (yes/no), date.
