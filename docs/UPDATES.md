# Android builds and the update life cycle

Cue ships as APK files, not from a store. This page says which files exist, how
they are published, and how the app finds and installs a new one.

## The four files

A release build writes four APKs (the Gradle ABI split in
`apps/mobile/plugins/with-abi-splits.ts`):

| File | Runs on | Note |
|------|---------|------|
| `app-arm64-v8a-release.apk` | almost every phone from the last eight years | smallest file, the default |
| `app-armeabi-v7a-release.apk` | older and low-cost 32-bit phones | |
| `app-x86_64-release.apk` | phone emulators and Intel tablets | |
| `app-universal-release.apk` | all of the above | fallback, biggest file |

All four carry the same `versionCode`, so an update from any file installs over
any other file.

Android version is not a build split: one APK covers Android 7.0 and newer
(`minSdkVersion 24`). Picture-in-picture needs 8.0.

## Where the files go

1. `bun run build:apk` in the repo root (prebuild + `assembleRelease`).
2. `bun run publish:android`. This copies the four APKs to
   `apps/www/public/updates/` and writes `apps/www/public/updates/android.json`
   with the version, the version code, the size and the SHA-256 of each file.
   The publish script carries the existing `releases` list forward and adds
   the new release at the top, so the app can offer earlier builds too. The
   download URLs in each entry point at the GitHub Release for that version,
   not at the site.
3. Upload the four APKs to that release. The script prints the ready
   `gh release create` command for the version in `apps/mobile/app.json`. Use
   `UPDATE_VERSION` and `UPDATE_VERSION_CODE` when the APKs were built before a
   version bump, so the file matches the build.
4. Commit and push `android.json`. The deploy of `apps/www` carries it, because
   it is in its `public/` folder.

The APK files are not kept in git (`.gitignore`), so the site never serves them.
A deploy holds only the files in git: that is why a URL under
`cue.karume.one/updates/` for an APK gave 404. The release is the only home for
the builds; `android.json` is served by the site.

## How the app updates itself

`apps/mobile/src/features/updates/` holds the whole run:

- **Check.** `service.checkForUpdates()` reads
  `https://cue.karume.one/updates/android.json` (or
  `EXPO_PUBLIC_UPDATE_MANIFEST_URL`). It runs 0.8 s after the first screen, at
  most once every 6 hours. About > Check for updates runs it on demand and
  always shows an answer.
- **Compare.** The latest published `versionCode` is compared with the code in
  the running app. `minimumVersionCode` in the file can still mark a build that
  must be installed before the app is used again: the dialog then has no
  "Later". A build that is more than 10 releases behind (all releases count,
  including patch releases) gets a full-screen block that stays until the
  latest APK is installed. The block is saved, so an offline restart does not
  unlock the app. A build within 10 releases is never forced to update.
- **Offer.** The dialog shows the version, the notes and the download size
  before any data is spent. "Later" hides it for 24 hours. "Skip this version"
  hides it until the next version code.
- **Pick a release.** About > Check for updates opens the update sheet with a
  taller scroll area listing every release in the manifest, newest first. The
  installed build is marked "Installed" and the newest one "Latest". The user
  can pick any release, then download and install it. An older release shows a
  note that Android may ask to uninstall Cue first, because Android refuses to
  install a lower version code over a higher one. A forced block only allows
  the latest release.
- **Pick the file.** `apkForDevice()` reads the phone's CPU types
  (`expo-device`) and takes the matching APK; the universal file is the fallback.
- **Download.** Into the app cache, with a progress bar and Cancel. A cancelled
  or failed download leaves no partial file.
- **Install.** The app opens the Android installer on the file
  (`expo-intent-launcher` with a `content://` address). The first time, Android
  needs "install unknown apps" for Cue; the dialog offers the settings page.
- **Finish.** The installer replaces the app and Android starts the new build.
- **Return from the permission page.** On the onboarding step "Install updates
  from Cue", the button opens the Android "install unknown apps" page for Cue.
  Cue checks for the grant every half second. When the switch turns on, Cue
  comes back to the front and finishes the step by itself. If Android blocks
  that return, Cue posts an "Install permission granted" notification that
  opens the app. The waiting mark is saved in app preferences, so the return
  still works when Android restarts Cue after the grant (Android 11+).

The permission `REQUEST_INSTALL_PACKAGES` is in `app.json`, so a prebuild keeps
it.

## Checking an update without publishing

Serve a folder on the computer and point the dev build at it:

```sh
cd apps/www/public/updates && python3 -m http.server 8000
adb reverse tcp:8000 tcp:8000
EXPO_PUBLIC_UPDATE_MANIFEST_URL=http://127.0.0.1:8000/android.json bun run dev
```

Raise `versionCode` in `apps/mobile/app.json`, run `bun run build:apk` and
`bun run publish:android`, then open the app. The dialog must appear, the
download must finish, and the Android installer must open.
