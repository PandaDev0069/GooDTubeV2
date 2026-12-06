# GooDTube

GooDTube is an Android and iPhone app for intentional YouTube use. It shows the official YouTube mobile website with Shorts filtering enabled. It adds a daily time limit and blocked times, enforced by the app itself, plus a local usage dashboard. GooDTube stores its settings and usage history on the device and has no account, analytics or server of its own. Android may include this data in system backups, depending on your device settings.

GooDTube is an independent project. It is not affiliated with, endorsed by or sponsored by YouTube or Google. YouTube is a trademark of Google LLC. Your use of the YouTube website inside the app is subject to YouTube's terms.

## Download — v1.0.0

[Release page](https://github.com/PandaDev0069/GooDTubeV2/releases/tag/v1.0.0)

| Platform | File | Requirements |
|---|---|---|
| iPhone | [GooDTube-1.0.0-ios-unsigned.ipa](https://github.com/PandaDev0069/GooDTubeV2/releases/download/v1.0.0/GooDTube-1.0.0-ios-unsigned.ipa) (12.7 MB) | iOS 16.4 or later. **Unsigned:** you sign it yourself, see below |
| Android | Temporarily unavailable | See [Android](#android) |
| Checksum | [SHA256SUMS.txt](https://github.com/PandaDev0069/GooDTubeV2/releases/download/v1.0.0/SHA256SUMS.txt) | — |

IPA SHA-256: `d071376ffeaa6fdbdf3be8ae0bf01661742dcc1733c3d89664bd260161d7a957`

The IPA was built from commit `a16bb47`. The tag `v1.0.0` adds only documentation and this license. Inside the app, the version still reads 0.1.0 (build 1), and the app identifier is `com.placeholder.goodtube`.

To check a download on Windows, run the following, and compare the result with the value above:

```powershell
Get-FileHash .\GooDTube-1.0.0-ios-unsigned.ipa -Algorithm SHA256
```

On macOS, use `shasum -a 256 <file>`.

## Android

The Android download was withdrawn from v1.0.0 on 2026-12-07. It was a test build signed with a shared development key, and anyone with that key can sign an APK that Android would accept as an update to it. A later release will bring an Android build signed with a private key. Until then, there is no Android download.

If you already installed the withdrawn test APK:
- It keeps working. Its SHA-256 was `f2d33ad791cff8a907864dbeb8981db1751f36f39b6b8ac4ebabafb21c29c7a3`.
- Do not install GooDTube updates from anywhere other than this repository's releases.
- The later build may use a new app identifier. It then installs alongside the test build, with its own settings, usage history and website sign-in.
- If it uses the same identifier, the test build has to be removed first. Removing it deletes its local usage history, settings and website sign-in.

## Install on iPhone

The IPA needs your Apple Account to sign and install it. Choose a sideloading tool and follow its setup guide for Windows or macOS. [Sideloadly](https://sideloadly.io/) · [AltStore Classic](https://faq.altstore.io/altstore-classic)

1. Download the IPA and check its SHA-256.
2. Connect the iPhone by USB. Unlock it, and tap **Trust** for the computer.
3. With Sideloadly, open `GooDTube-1.0.0-ios-unsigned.ipa` in the desktop app and start the install. With AltStore Classic, set up AltServer first, then import the IPA in AltStore on the iPhone. Your tool may assign a different bundle identifier when it signs the app.
4. On the iPhone, turn on **Settings → Privacy & Security → Developer Mode**, then restart when asked and confirm. This is needed on iOS 16 and later for self-signed apps.
5. If iOS says the developer is not trusted, go to **Settings → General → VPN & Device Management**. Select your Apple ID's developer app entry and tap **Trust**.
6. Open GooDTube from the home screen.

With a free Apple Account, refresh or re-sign the app within **7 days** to keep it working. Refresh the existing installation using the same account and bundle identifier to retain its data. [Apple developer account overview](https://developer.apple.com/help/account/basics/about-your-developer-account)

You are giving your Apple ID to a third-party tool. Use a tool you trust, or a separate Apple ID.

## What to expect in 1.0.0

- **Watch** shows the YouTube mobile website. Sign in there with your Google account if you want. Sign-in happens on Google's own page, and GooDTube does not collect or store your password.
- Shorts filtering is always enabled. GooDTube hides recognized Shorts surfaces and blocks recognized Shorts routes. A Short opened through a regular watch link may still play. The app shows a warning when filtering cannot be confirmed.
- Ads are not filtered.
- **Usage** shows today's Watch time and the last seven days. **Settings** has the daily limit and the weekly blocked times. When a limit or blocked time applies, Watch is replaced by a blocked screen, and playback stops.
- There is no background playback and no picture-in-picture.
- **Known limitations of this release:**
  - In landscape on Watch, the Usage and Settings tabs are hidden.
  - The Android build allows Android's own app-data backup.
  - Verification is limited. Android was tested on an emulator only. On iPhone, the owner reported that the sideloaded build works, but the individual iPhone checklist items were not reported.

  Details are in `docs/KNOWN-LIMITATIONS.md` and `docs/MVP-ACCEPTANCE.md`.

## License

[MIT](LICENSE). Third-party packages used by the app keep their own licenses.

---

# Development handoff
Revision 3 · 2026-12-07 (1.0.0 release)

A cross-platform native-shell browser for intentional YouTube use. Start from an empty project; do not reuse the Swift/OAuth implementation.

## Read in order
1. `CLAUDE.md` — binding engineering instructions and workflow.
2. `docs/01-requirements.md` — scope and acceptance criteria.
3. `docs/02-architecture.md` — system design, interfaces and storage.
4. `docs/03-development-plan.md` — Windows setup and gated milestones.
5. `docs/04-testing.md` — test matrix and release gates.
6. `docs/05-decisions-and-risks.md` — assumptions, blockers and references.
7. `docs/STATUS.md` — living implementation record.
8. `docs/MVP-ACCEPTANCE.md` — what is accepted, on which platform, and what is still open.
9. `docs/KNOWN-LIMITATIONS.md`, `docs/MAINTENANCE.md`, `docs/IOS-TEST-CHECKLIST.md`, `CHANGELOG.md`.

Runtime behavior counts as verified only where `docs/STATUS.md` records evidence for a platform; everything else is unverified.

## Development (added in M0)
Toolchain and verified versions are recorded in `docs/STATUS.md`. Use Windows PowerShell; Node >= 22.13 (repo pins `.node-version`), npm.

```powershell
npm ci                    # clean install from package-lock.json
npm run check             # lint + typecheck + format:check + test:ci
npm run doctor            # expo-doctor dependency/config checks
npm run android           # local Android dev build (needs JDK 17 + Android SDK, see docs/STATUS.md)
npm start                 # Metro for an installed development build
npm run ios:build:dev     # EAS cloud iOS development build (owner signs in to EAS/Apple interactively)
```

- Routes live in `src/app/` (Expo Router template convention); feature code in `src/features/`, shared code in `src/shared/`, tests in `tests/`.
- `android/` and `ios/` are generated (Continuous Native Generation) and are not committed; configure native behavior in `app.config.ts`.
- The app identifier in `app.config.ts` is `io.github.pandadev0069.goodtube`, approved by the owner on 2026-12-07 (ADR-056). Release builds are signed with the owner's upload key (see "Release signing" below).
- Debugging: press `j` in the Metro terminal to open React Native DevTools; `m` opens the dev menu. Android WebView content can be inspected from desktop Chrome at `chrome://inspect` on debug builds (M1+).

## Windows: Android native build setup
On Windows, `npx expo run:android` can fail in a `buildCMakeDebug` task with `ninja: error: ... Filename longer than 260 characters` (or a `mkdir ... No such file or directory` error). The New Architecture compiles native code under `android/app/.cxx`, where object file paths contain the project path twice and can exceed 300 characters. The Android SDK's default CMake 3.22.1 bundles Ninja 1.10.2, which does not support long paths. A shorter project folder alone does not fix this. Background: [Expo — Windows long paths](https://docs.expo.dev/troubleshooting/windows-long-paths/).

One-time setup per Windows machine (no project files change; EAS builds are unaffected):
1. Windows long paths must be enabled: registry value `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled` = `1` (administrator; restart afterwards). Check with `(Get-ItemProperty HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem).LongPathsEnabled`.
2. In Android Studio: Settings → Languages & Frameworks → Android SDK → SDK Tools, tick **Show Package Details**, and install a CMake version that bundles Ninja 1.12 or later. This project is verified with **CMake 4.1.2** (Ninja 1.12.1); Expo's guide names 3.31.6.
3. Create or edit `%USERPROFILE%\.gradle\gradle.properties` and add `android.cmakeVersion=4.1.2` (use the version installed in step 2).
4. Delete generated native build folders so they are reconfigured: `android/app/.cxx`, `android/app/build` and any `node_modules/*/android/.cxx`. Then run `npx expo run:android` again.

Verify with `& "$env:ANDROID_HOME\cmake\4.1.2\bin\ninja.exe" --version` (expect 1.12 or later). Keep the project in a short path such as `C:\dev\GooDTubeV2` as well. Under CMake 4, the NDK 27 toolchain prints non-fatal "Compatibility with CMake < 3.10" deprecation warnings.

## Standalone Android build (M6.6)
The release variant embeds the JavaScript bundle and runs without Metro. Production behavior differs from the development build: WebView debugging is off (`webviewDebuggingEnabled={__DEV__}`), the app log (`devLog`) writes nothing, and the APK is not debuggable.

Build (Windows PowerShell, after the setup above):

```powershell
npm ci
npx expo prebuild --platform android   # only if android/ does not exist yet
cd android
.\gradlew.bat assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk` (about 96 MB, all CPU architectures). The first release build takes about 20 minutes; later ones about 3. Build outputs are not committed.

If `android/` is older than a change to `app.config.ts` or the icon assets, it is stale: prebuild does not rewrite generated resources in place. Regenerate in an isolated folder from a commit instead of editing the working copy (used for the icon build of 2026-12-06):

```powershell
git clone --no-hardlinks C:\dev\GooDTubeV2 C:\dev\gtb   # short path; then: git -C C:\dev\gtb remote remove origin
cd C:\dev\gtb
npm ci
npx expo prebuild --platform android --no-install
cd android
.\gradlew.bat assembleRelease
```

Check the result before installing (build-tools 37.0.0):

```powershell
& "$env:ANDROID_HOME\build-tools\37.0.0\apksigner.bat" verify --verbose --print-certs app\build\outputs\apk\release\app-release.apk
& "$env:ANDROID_HOME\build-tools\37.0.0\aapt2.exe" dump badging app\build\outputs\apk\release\app-release.apk | Select-String "package:|debuggable"
```

`apksigner` must print `Verifies`, and its certificate SHA-256 must be the owner's upload certificate (recorded in `docs/STATUS.md`), never `CN=Android Debug`. `aapt2` must show `io.github.pandadev0069.goodtube` and must not list `application-debuggable`. Keep a labelled copy outside Git, for example `C:\dev\GooDTube-builds\GooDTube-<version>-<commit>.apk`.

Install on a device or emulator with USB debugging enabled:

```powershell
adb install -r android\app\build\outputs\apk\release\app-release.apk
adb shell dumpsys package io.github.pandadev0069.goodtube | Select-String pkgFlags   # must not list DEBUGGABLE
```

### Release signing (since 1.0.1, ADR-056)
Release builds are signed with the owner's private upload key. The plugin `plugins/withReleaseSigning.js` adds the signing configuration at prebuild, because `android/` is generated. The key and its passwords never enter the repository.

- **Debug builds** (`npm run android`) still use the template's debug key.
- **A release build without the key settings fails** with `GooDTube release signing: set …`. It never falls back to the public debug key, which signed the withdrawn v1.0.0 test APK (ADR-044).

**One-time setup on the build PC.** Run these yourself, and type the password only into `keytool` and your own `gradle.properties`, never into a chat or a committed file.

1. Create the key. `keytool` asks for a password and your name details; with PKCS12, the key password is the same as the store password.

   ```powershell
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.android-keys" | Out-Null
   keytool -genkeypair -v -storetype PKCS12 -keystore "$env:USERPROFILE\.android-keys\goodtube-upload.p12" -alias goodtube -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Add these lines to `%USERPROFILE%\.gradle\gradle.properties`, using forward slashes in the path:

   ```properties
   GOODTUBE_UPLOAD_STORE_FILE=C:/Users/<you>/.android-keys/goodtube-upload.p12
   GOODTUBE_UPLOAD_KEY_ALIAS=goodtube
   GOODTUBE_UPLOAD_STORE_PASSWORD=<your password>
   GOODTUBE_UPLOAD_KEY_PASSWORD=<the same password>
   ```

3. Back up the `.p12` file and its password somewhere safe outside this PC. Without them, no update for `io.github.pandadev0069.goodtube` can ever be signed again: users would have to install a new app and lose their data.

4. Print the certificate fingerprint, which is public and safe to share, and record it in `docs/STATUS.md`:

   ```powershell
   keytool -list -v -keystore "$env:USERPROFILE\.android-keys\goodtube-upload.p12" -alias goodtube
   ```

**Identifiers and updates.**
- The identifier `io.github.pandadev0069.goodtube` is permanent; only builds signed with the same upload key can update it.
- The withdrawn test build `com.placeholder.goodtube` is a separate app. It stays installed beside the new one, with its own data, until you remove it.
- The app is not published to any store.

## Unsigned iPhone IPA (GitHub Actions)
There is no Mac in this setup. `.github/workflows/ios-unsigned-ipa.yml` builds an **unsigned** Release IPA on a GitHub-hosted `macos-26` runner, for the owner to sign and sideload on their own iPhone. It uses no EAS, Apple account, device registration, App Store or TestFlight.

- **Trigger.** A push to the branch `build/ios-unsigned-ipa`, or a manual run. Pushes to `master` never start it. Push only after the owner has approved the destination and the push. The repository `PandaDev0069/GooDTubeV2` is **public** (owner decision, 2026-12-06), so the pushed source is public too, and standard runners cost no included minutes. In a private repository, macOS minutes count 10× against the included quota; check the quota before pushing.
- **Steps.** It uses the Node version in `.node-version` and runs `npm ci`, `npx expo prebuild --platform ios --no-install` and `pod install`. It then runs `xcodebuild -configuration Release -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO` (Expo SDK 58 needs Xcode 26.4 or later). The Release configuration embeds `main.jsbundle`, so the app runs without Metro.
- **Packaging and checks.** The complete `.app` is zipped under `Payload/` as `GooDTube-ios-unsigned.ipa`. Before the upload, the workflow unpacks the IPA and checks that:
  - the executable is arm64 with build platform `IOS` (not the simulator), and `DTPlatformName` is `iphoneos`;
  - `CFBundleIdentifier` is `io.github.pandadev0069.goodtube` and the version is `1.0.1` (the values in the workflow's `EXPECTED_*` settings; before 1.0.1 they were `com.placeholder.goodtube` and `0.1.0`);
  - the app icon is compiled into `Assets.car` from an opaque 1024 × 1024 source;
  - `main.jsbundle` is embedded.

  The results and the SHA-256 are written to `verify-report.txt` and the job summary.
- **Run it.**

  ```powershell
  git push origin <commit>:refs/heads/build/ios-unsigned-ipa
  gh run list --workflow ios-unsigned-ipa.yml --branch build/ios-unsigned-ipa --limit 1
  gh run watch <RUN_ID> --exit-status
  gh run download <RUN_ID> --name GooDTube-ios-unsigned --dir C:\dev\GooDTube-builds\ios-<commit>
  ```

  Without a signed-in `gh`, download the `GooDTube-ios-unsigned` artifact (a zip) from the run page in the browser; artifact downloads need a signed-in GitHub account. Compare the IPA's SHA-256 with `GooDTube-ios-unsigned.ipa.sha256` from the same artifact. Artifacts expire after 7 days.
- **Sideloading.** The owner signs the IPA with their own tool and Apple ID. Some signing tools rewrite the bundle identifier `io.github.pandadev0069.goodtube` (ADR-056); the v1.0.0 IPA still carries `com.placeholder.goodtube`. An unsigned or free-account-signed app is a test build; it is not the native iOS acceptance build of `docs/IOS-TEST-CHECKLIST.md` until the N-items have run on it.
