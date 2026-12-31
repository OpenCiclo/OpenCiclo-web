# iOS app

OpenCiclo
Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
This page: Apache License 2.0. The app's code (`apps/`): GNU AGPL 3.0, see [apps/LICENSE.md](../apps/LICENSE.md)

Ciclo for iOS is the web app packaged as an iOS app, the same way as the Android app. Read [android.md](android.md) first: this page only says what is different.

**Status (2026-12-25): level with the Android app; it runs on an iPhone simulator; nobody has used it on a real iPhone.** Swift, the storyboards, and the Xcode project file were written on Windows without Xcode. On every pull request the CI job `ios` compiles the app, also as the release for a real iPhone. When something of iOS changes, the workflow `ios-simulator.yml` [uses it on a simulator](#the-simulator-test). The section [First session on a Mac](#first-session-on-a-mac) is the work list, and [Before the App Store](#before-the-app-store) what is left to publish.

## How it is built

```text
apps/web     npm run build:ios   →  apps/web/out-ios/            (static export)
apps/mobile  cap sync ios        →  ios/App/App/public           (copied, not in git)
Xcode        ios/App/App.xcodeproj  →  the app
```

- `npm run build:ios` (in `apps/web`) sets `CICLO_TARGET=ios`. It is the Android export with another target: the same `page.android.tsx` / `layout.android.tsx` routes, written to `out-ios`, with `NEXT_PUBLIC_CICLO_TARGET=ios` baked in.
- `apps/web/lib/app-target.ts` has three flags. `IS_NATIVE_APP` is true in both apps and guards almost everything (phone layout, on-device storage, native HTTP, share sheet, swipes). `IS_ANDROID_APP` and `IS_IOS_APP` are for what only one system has.
- `apps/mobile/capacitor.config.ts` picks the export from the platform named on the command line. Always name it: `npx cap sync ios`, never a bare `npx cap sync`.
- `npm run build:ios` in `apps/mobile` does all of it: the export, the version numbers, `cap sync ios`.
- The Xcode project uses Swift Package Manager (Capacitor 8's default). There is no CocoaPods step.
- Version: `apps/mobile/version.json` is still the only source. `scripts/sync-ios-version.mjs` writes it into the Xcode project (`versionName` → version, `versionCode` → build number).

## What differs from Android

| Topic | Android | iOS |
| --- | --- | --- |
| Native plugin | `DeviceVaultPlugin.java` | `ios/App/App/DeviceVaultPlugin.swift`: same methods, same error codes |
| Host activity | `MainActivity.java` | `ios/App/App/CicloViewController.swift` |
| WebView origin | `https://localhost` | `capacitor://localhost` (allowed for sign-out in `lib/server/http.ts`) |
| Client header | `x-ciclo-client: android/<versionCode>` | `ios/<versionCode>`; its minimum is `MIN_IOS_VERSION_CODE` |
| Key storage | Android Keystore key per file | A random AES-256 key per file, kept in the Keychain (this device only) |
| App lock | Fingerprint or screen lock | Face ID, Touch ID or the passcode (`.userPresence`) |
| Screenshots | `FLAG_SECURE` with the app lock | Cannot be blocked on iOS. The app switcher is always covered. |
| Export, "Save on this phone" | `ACTION_CREATE_DOCUMENT` | "Save to Files" (`UIDocumentPickerViewController`) |
| Orientation | Upright | Upright |
| Back button | `window.cicloBack()` | None. Sheets close with their own controls. |
| Old WebView page | `webview-update.html` guard | Not used. The deployment target is iOS 16.4, the oldest WebKit the bundle runs on. |
| Store link | Google Play | `APP_STORE_URL` in `lib/app-target.ts`, null until the app has an App Store id |
| Policy, `/delete-account`, Help | Always | In the app; on the website once `APP_STORE_URL` is set (`IOS_APP_SHOWN`) |
| Safe areas | Capacitor's `SystemBars` keeps the page inside the bars | `viewport-fit=cover`; `--safe-top` in `globals.css` keeps the top clear |

### Storage

Files live in `Library/Application Support/CicloVault/`, excluded from backups. Names and formats are the Android ones (`device-diary.json`, `device-phrase.bin`, `hosted-phrase.bin`, `pending-signup.bin`, `hosted-diary-copy.json`).

A sealed file (phrase, pending sign-up) is: format byte `2`, mode byte, alias length, alias, nonce length, nonce, AES-GCM ciphertext and tag. The alias names the Keychain item (service `com.openciclo.app.vault-keys`) that holds the key. As on Android, a write makes a new key under a new alias, and the old keys go only once the new file reads back.

- Keys without a check: `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`.
- The app-lock key: `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` with `.userPresence`. iOS deletes it when the passcode is turned off; the app then reports `KEY_INVALIDATED` and asks for the 12 words.
- Keychain items survive an uninstall; the files do not. A leftover key opens nothing.
- WebKit's own storage (display settings, last email, the phrase locked with a password) and the cookies are marked as not for backups too, at every start (`keepWebDataOutOfBackups`).

### Wording

Texts that name Google Play, the fingerprint, or the screen lock have an iOS wording: key `<name>Ios`, right after the key it replaces in every language file, listed in `lib/locales/ios-copy.ts`. `messagesFor` swaps them in the iOS build. They are machine translations like the rest.

### Clipboard

`copySensitive` keeps the phrase off Universal Clipboard (`localOnly`) and gives it a two-minute life. `clearCopied` empties the clipboard only if nothing was copied since (same change count), without reading it.

## Run it

You need a Mac with Xcode 16 or later, Node 24, and the repository.

```sh
cd apps/web && npm ci
cd ../mobile && npm ci
```

**Simulator, local stack** (the simulator reaches the Mac's `localhost`):

```sh
docker compose up -d db mailpit          # repo root
cd apps/web && npm run dev               # needs .env.local, see README
cd apps/mobile && npm run build:ios && npm run open:ios
```

Then pick a simulator in Xcode and press Run.

**A real iPhone.** `localhost` on a phone is the phone. Build against production instead:

```sh
cd apps/mobile && CICLO_API_BASE=https://www.openciclo.com npm run build:ios && npm run open:ios
```

In Xcode: target **App** → **Signing & Capabilities** → choose a team. A free Apple ID works for seven days per install; the Apple Developer Program removes that limit and is needed for TestFlight. Production has real users: test with a throwaway account, or with "Only on this device".

**Debugging the page.** `ios/debug.xcconfig` makes debug builds inspectable: Safari on the Mac → Develop → the device → Ciclo.

**Release guard.** A Release build runs `ios/scripts/verify-build-info.sh`. It fails unless the export is an iOS export, names an https host that is not local, was built from `HEAD`, and has the Xcode project's version. Same rule as Gradle's `verifyReleaseBuildInfo`: fix the export, never the guard.

## Building in the cloud with EAS

Expo's build service (EAS Build) has Macs. Ciclo is not an Expo app, so it uses a custom build config instead of Expo's own steps. Everything EAS needs is in `apps/mobile/eas/`: `eas.json`, `.eas/build/*.yml`, and a minimal `app.json` that only names the EAS project.

```sh
cd apps/mobile/eas
npx eas-cli@latest login
EAS_BUILD_SKIP_LOCKFILE_CHECK=1 npx eas-cli@latest build --platform ios --profile ios-simulator
```

- `ios-simulator` exports the web app, runs `cap sync ios`, and compiles for the simulator, unsigned. It needs no Apple account. Use it to see compiler errors without a Mac. The `.app` it uploads runs only on a Mac's simulator, not on an iPhone.
- `ios-testflight` is the signed release for a real iPhone: [next section](#a-signed-build-for-testflight).
- Run EAS commands from `apps/mobile/eas`. The whole repository is uploaded (the job needs `apps/web`), from the last commit only (`requireCommit`): the working tree must be clean, untracked files included. A second checkout (`git worktree add`) is an easy way to get one.
- The EAS CLI only finds `ios/*.xcodeproj`, and Capacitor keeps the project in `ios/App`. So `apps/mobile/eas/ios/App.xcodeproj` is a copy of the project file and the scheme, there for the CLI's checks only; the job builds the real project. `scripts/sync-ios-version.mjs` keeps the copy identical (`--check` in CI).
- `.gitattributes` keeps LF line endings in what the Mac reads. A build started from Windows without it fails: Xcode cannot find the release guard script.
- The free EAS plan has a monthly limit of iOS builds.
- Do not run `create-expo-app` or `expo prebuild` here: they would create a React Native app next to this one.

### A signed build for TestFlight

TestFlight puts the app on an iPhone without a Mac and without a cable. It needs the paid Apple Developer Program, and the app created in App Store Connect with bundle id `com.openciclo.app`.

**1. Build.** From a clean checkout of the commit to ship:

```sh
cd apps/mobile/eas
npx eas-cli@latest login
EAS_BUILD_SKIP_LOCKFILE_CHECK=1 npx eas-cli@latest build --platform ios --profile ios-testflight
```

The first time, it asks to sign in to the Apple account and offers to create the distribution certificate and the provisioning profile: accept. Expo keeps both for the next builds; nothing of them goes in the repository. The person who owns the account does this step, codes included.

**2. Send it to Apple.**

```sh
npx eas-cli@latest submit --platform ios --latest --profile ios-testflight
```

The first time, it offers to create an App Store Connect API key, which Expo also keeps.

**3. Install it.** Apple takes some minutes to process the build. Then, in App Store Connect → the app → TestFlight: answer the encryption question (the facts are in [app-store/listing.md](app-store/listing.md)), create an internal group, and add the tester. Internal testers are users of the App Store Connect account and need no review by Apple. On the iPhone (iOS 16.4 or later), install Apple's TestFlight app and accept the invitation.

What to know:

- The app talks to production, with real users: test with "Only on this device", or with an account made for the test and deleted after it.
- App Store Connect refuses a build number it has seen. Before the next upload raise `versionCode` in `apps/mobile/version.json`, run `node scripts/sync-ios-version.mjs` in `apps/mobile`, and commit. Android uses the same number.
- `.eas/build/ios-testflight.yml` archives the real project. EAS only knows how to sign `apps/mobile/eas/ios/App.xcodeproj`, so the job copies the signed settings over the real project file, in its own checkout.
- The Xcode version is fixed in `eas.json` (26.6), so that a new EAS image never changes a release by surprise. Apple asks for Xcode 26 or later now, and for the iOS 27 SDK from April 2027: move to an Xcode 27 image before that, and run the simulator test with it.

## First session on a Mac

For whoever picks this up (a person or a coding agent). Work on a branch from `main`. Read `agents.txt` first.

### 1. Make it compile

```sh
cd apps/mobile && npm ci && (cd ../web && npm ci)
npm run build:ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

CI does the same. To run the app and not only compile it, sign it ad hoc: `CODE_SIGN_IDENTITY=-` in place of `CODE_SIGNING_ALLOWED=NO` (the simulator's Keychain refuses an unsigned app). If a later change breaks it, the places written without Xcode are:

- `DeviceVaultPlugin.swift`: Keychain dictionary types, `LAContext` use, `UIPasteboard.setItems` options, `CAPPluginCall` accessors.
- `CicloViewController.swift`: the `capacitorDidLoad` override, key-value observation of `isLoading`.
- `App.xcodeproj/project.pbxproj`: the three files and the build phase added by hand (ids start with `C1C1000`). If Xcode cannot open the project, restore the template with `git show` of Capacitor's version and add `CicloViewController.swift`, `DeviceVaultPlugin.swift` and `PrivacyInfo.xcprivacy` to the App target in Xcode, plus a first build phase that runs `/bin/sh "${SRCROOT}/../scripts/verify-build-info.sh"`.
- `Base.lproj/LaunchScreen.storyboard`: written by hand. If Interface Builder rejects it, rebuild it: background color `BrandBackground`, image `SplashMark` 160×160 centred.
- `App.xcscheme`: the shared scheme, in git. If `xcodebuild -list` does not show `App`, open the project once in Xcode and share it again.

### The simulator test

The workflow `ios-simulator.yml` installs the app on an iPhone simulator and uses it like a person (`apps/mobile/ios/smoke/`, an Xcode UI test with a project of its own, so the app's project stays as it is). It takes about ten minutes, so it runs only when the iOS project, the native storage, the sign-in or the cryptography change. **Run it by hand before every iOS release** (Actions → iOS simulator → Run workflow).

`SmokeTests` creates an "Only on this device" diary, logs a day, kills and reopens the app, writes a note, exports to Files, switches the appearance, turns the phone and locks the app with a simulated Face ID. Then it looks at the simulator's disk: the exported file is whole, nothing is left in the temporary folder, and the app's folders are out of backups.

`HostedTests` creates a 12-word account, logs a day, signs out, signs in again with the words, finds the day and deletes the account, against a server and a database that live in the job. At the end the database must have no account left, and the deleted one must have had a post-quantum key. The script refuses to run it with an app exported for any other host.

In the CI both run one after the other on the same simulator (`all`), which starts without the services of iOS that Ciclo does not use (`scripts/quiet-services.txt`: Siri, iCloud, photos, news…): with them, GitHub's Macs spend minutes on the first start and the tests are slower. If Ciclo starts to use one of them, take it off that list.

Pictures of every screen are in the run's `ios-simulator` artifact (kept 14 days). On a Mac:

```sh
apps/mobile/ios/scripts/smoke.sh <path to App.app> <output folder> [SmokeTests | HostedTests | all]
```

When a label it taps changes in `lib/i18n.ts`, change it in `apps/mobile/ios/smoke/Tests/` too.

### 2. Check on the simulator, then on the iPhone

The simulator test covers parts of 2, 3, 4, 6, 8 and 10. The rest, and everything on a real iPhone, is still to do. Go through it in this order.

1. **Start.** Launch screen (mark on the page background, light and dark), then the moving web splash, with no white flash and no jump of the mark between the two.
2. **Layout.** Nothing under the status bar or the camera island; the tab bar sits above the home indicator; sheets reach the bottom edge. Scroll Calendar, Patterns, Learn, Settings. On Learn, scroll until the compact filter bar appears: it should sit below the status bar and take over just as the row of filters goes under it. Open the phase card: it stops below the status bar. Turn the iPhone on its side: the app stays upright.
3. **"Only on this device".** Create a diary, log a day, kill the app, open it again: the diary is there and opens by itself.
4. **App lock** (real iPhone for Face ID; the simulator has Features → Face ID). Turn it on in Settings: the system asks once. Close the app and open it: the system asks once, not twice, before anything of the diary shows. Background the app for more than 30 seconds: it asks again. Cancel: the lock screen says so and offers the phrase. Turn it off.
5. **App switcher.** Swipe up: the card shows the mark, not the diary.
6. **Hosted account** (local stack on the simulator). Email sign-up with the code from Mailpit (`http://localhost:8025`); kill the app while waiting for the code and reopen: it resumes on the code step. Sign in with "Keep me signed in", kill, reopen: still signed in. Sign out.
7. **Offline.** Signed in and kept: stop `npm run dev`, reopen the app: the read-only copy opens. Start the server again: editing comes back. Sign out while offline, then check the session cookie is gone (sign in again is required).
8. **Export.** Settings → export JSON and CSV: the app asks where. **Save on this phone** opens "Save to Files": save, cancel, and close it by swiping down (the app must answer each time, and offer to export again). **Share** opens the share sheet with the file. An iPad can run the app in a phone-sized window, and Apple may review it on one: neither may crash there.
9. **Phrase.** Copy the phrase in onboarding, paste it in Notes; about a minute later the clipboard is empty. Scan the phrase QR: iOS asks for the camera once, and the scanner shows the picture.
10. **Theme.** Settings → Night while the iPhone is in light mode, and Day while it is in dark mode: the status bar text and the keyboard follow the app.
11. **Swipes.** Calendar month swipe, day sheet drag-to-close, Learn article drag-to-close, phase card drag-up.
12. **Links.** A link to a web-only page (`/delete-account` from the privacy policy) opens Safari, not the WebView.
13. **Backups.** After a sign-in, in Xcode → Devices → download the app container: `Library/WebKit` and `Library/Application Support/CicloVault` carry the "excluded from backup" attribute (`xattr -l` shows `com.apple.metadata:com_apple_backup_excludeItem`).
14. **Newer features.** Pregnancy mode, the temperature chart, Friends (needs an account), the 12 words in Settings with copy and save, Send feedback (it reaches `/console/feedback` as `ios`).
15. **Text fields.** Tapping a field does not zoom the page; the keyboard does not cover the field being typed in.

### 3. Known gaps and decisions for the owner

- `APP_STORE_URL` is null, so the "update" notices have text and no button on iOS.
- The camera and Face ID questions are translated in `InfoPlist.xcstrings`. Machine translations, like the rest of the interface: they need a native review.
- `PrivacyInfo.xcprivacy` declares no collected data types. Fill it in with the App Store privacy answers (facts for them in [app-store/listing.md](app-store/listing.md)).
- Export compliance: `ITSAppUsesNonExemptEncryption` is not set; decide it when the first build goes to App Store Connect. The facts are in [app-store/listing.md](app-store/listing.md).
- The iPhone passages of the privacy policy, `/delete-account` and Help are written and show in the app. The website shows them once `APP_STORE_URL` is set. Like the rest of the policy, they need a legal review.
- The app icon is the sea on a full dark square (`renderSquareIcon` in `apps/web/scripts/brand-icons.mjs`). A design choice to confirm.
- iPhone only (`TARGETED_DEVICE_FAMILY = 1`), decided on 2026-12-25; the CI job `ios` checks it in the release build. Apple lets an app add iPad later, but not drop it once it is out. To add it: `"1,2"`, all four orientations under `UISupportedInterfaceOrientations~ipad` in `Info.plist`, a look at every screen, and iPad screenshots.
- No "swipe from the edge to go back" gesture.
- Pinch zoom is off in the iOS app (`maximumScale: 1`), to stop WebKit zooming into small text fields.

## Before the App Store

1. Apple Developer Program membership (99 USD a year). As an individual, the store shows your legal name as the seller; as an organisation it asks for a D-U-N-S number and takes longer.
2. In App Store Connect, create the app with bundle id `com.openciclo.app`. Its page has the Apple ID, a number: the store address is `https://apps.apple.com/app/id<number>`.
3. In one pull request: `APP_STORE_URL` with that address (`apps/web/lib/app-target.ts`) and today's date in `PRIVACY_POLICY_UPDATED` (`apps/web/lib/privacy/policy.ts`). Merged, the website's policy, `/delete-account` and Help cover the iPhone app. Do it before the review: Apple reads them.
4. The decisions above: privacy answers and `PrivacyInfo.xcprivacy`, export compliance.
5. The whole [checklist on a real iPhone](#2-check-on-the-simulator-then-on-the-iphone).
6. A [signed build with EAS](#a-signed-build-for-testflight), or on a Mac: archive in Xcode from an export made with `CICLO_API_BASE=https://www.openciclo.com npm run build:ios` at a clean `HEAD`, then upload to TestFlight. Every upload needs a higher `versionCode` in `apps/mobile/version.json`.
7. Texts, screenshots and notes for the reviewer: [app-store/listing.md](app-store/listing.md).
