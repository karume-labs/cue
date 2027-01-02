# Cue version 2.0.0 release plan

Status: plan only. No build has started. Date: 2026-12-31.

## 1. Current state

- Local `main` is at `48a7a54` (1.0.14 site commit).
- `origin/main` is at `83dbba2` ("Release Cue 1.0.15"). Tag `v1.0.15` and the GitHub release are published.
- 1.0.15 contains only the scroll fix (`RefreshControl.tsx`), the version bump, and site metadata.
- The local folder has all version 2 work uncommitted: 332 changed tracked files (252 modified, 80 deleted) and 168 new files. Nothing is staged.
- The scroll fix is already in both 1.0.15 and the local work. Version 2 keeps it.
- The local emulator `expo_test` runs 1.0.15 (x86_64) with the onboarding skip set.

## 2. What goes into version 2.0.0

All uncommitted local work goes in. Grouped by area:

### A. Clips become Moments

- Rename the Clips tab and feature to Moments: `app/(tabs)/moments.tsx` replaces `clips.tsx`; `features/moments/` replaces `features/clips/`; `stores/moments-store.ts` and `services/moments/`.
- New Moments tab: toolbar, search, filters, categories, grouping by title, moment cards and thumbnails, actions sheet, edit sheet, photo moments, save flow.
- Rename the native module `clip-exporter` to `moment-exporter` (Kotlin, config, index, assets).
- Rename share links and site routes: `/moment/[token]` replaces `/clip/[token]`; new `share-moment-token*` files in the app and the site; deep links in `shared/deep-links.ts`.
- Rename Clips to Moments in docs, legal pages, README, site pages, blog posts, FAQs, SEO text, share cards, and old release notes.

### B. Home header and app shell

- Bigger Cue logo (32 to 48) in the Discover header; small Discover and Library header changes.
- New `BottomBar` replaces the default bottom tab bar; long-press tab listeners; updates to `TabLayoutContent`, `TabLayoutState`, `TabIcon`, `SideRail`.
- `SeeMoreButton`, `BackButton`, `AnimatedScrollEndView`, toast and offline banner tweaks.
- Poster focus mode: `MediaFocusButton`, `MediaPosterFocus`, media detail scroll context.

### C. Player

- Precise seek filmstrip: `PreciseSeek*` components, hooks, controller, math, and tests.
- Moment sheet and moment recording from the player (`MomentSheet*`, `PlayerMomentSheet`, moment hooks and lib).
- Audio and brightness boost: `player-boost*`, warning sheet, boost session hook, react-native-video patch, and the `MODIFY_AUDIO_SETTINGS` permission.
- `PlayerLoadGate`, gesture HUD/seek bar updates, reduced motion, playback resume changes, player bottom bar changes.

### D. Photos and reels

- Full-screen photo viewer with zoom and download (`features/photo-viewer/`).
- Photo carousel: `CarouselBar`, `CarouselTray`, draft store, reels photo carousel and viewer hook.
- Photo moment flows in the player and Moments tab.

### E. Search

- Search filters and sorting sheet: filter button, sections, chips, catalog, documents, results, scoring, ranking, and tests.
- Ranking and result handling updates; settings and history semantic search support.

### F. Shows and episodes

- Sticky episodes header with season picker and search (`EpisodesStickyHeader`, `EpisodesHeaderContent`).
- All-season episode search (`use-all-season-episodes`, tests), show seasons utils, earlier episode prompt changes.
- Episode row changes (the "Watched" text was removed in the local work).

### G. Settings, theme, and history

- Settings split into sections: General, Player choices, History, Cues, About.
- Settings search bar, search index, semantic search, and empty state.
- Theme that follows the phone light/dark setting (`theme-mode.ts`, `app-theme.ts`), plus `immersive.ts`.
- History top bar/data changes and semantic history test; long-press feedback helper.

### H. Native, build, docs

- `react-native-video@6.19.2.patch`: audio and brightness boost support (Android and iOS patch files).
- `app.json`: `android.permission.MODIFY_AUDIO_SETTINGS`.
- `build-daemon.sh`: build the Go daemon for arm64 and amd64; `apps/mobile/package.json`: `expo run:android --all-arch`.
- `with-localhost-cleartext.ts`: debug cleartext for the emulator host (`10.0.2.2`). Dev-only change; include or drop before release.
- `AGENTS.md`, `README.md`, `apps/mobile/README.md`, `docs/PRIVACY.md`, `docs/TERMS.md`.

### Not in the release commit

- This plan file (`VERSION_2_PLAN.md`).
- Ignored/generated files: `node_modules/`, `apps/mobile/android/`, `daemon.aar`, `daemon-sources.jar`, `uniwind-types.d.ts`, `expo-env.d.ts`, APK copies in `apps/www/public/updates/`.
- 1.0.15 manifest data: keep it as the base, then regenerate it for 2.0.0.

## 3. Bring local main in line with 1.0.15 without losing work

Do this before any version 2 edit. The snapshot branch protects all local work.

```bash
# Make sure the remote refs are current.
git fetch origin

# 1. Save all local work as one commit on a work branch.
git switch -c v2-work
git add -A
git reset -- VERSION_2_PLAN.md   # keep this plan out of the release
git commit -m "WIP: version 2 work"
git branch backup/v2-pre-rebase  # extra safety point

# 2. Move local main to the published 1.0.15 release.
git switch main
git merge --ff-only origin/main  # main is now 83dbba2 (1.0.15)

# 3. Put the version 2 work on top of 1.0.15.
git switch v2-work
git rebase main
```

Expected conflicts (all five files that 1.0.15 changed):

| File | Resolution |
| --- | --- |
| `apps/mobile/src/components/ui/RefreshControl.tsx` | Both sides have the same fix. Keep the fixed file. |
| `apps/mobile/app.json` | Keep `MODIFY_AUDIO_SETTINGS`. Set version `2.0.0` and versionCode `23`. |
| `apps/www/src/lib/constants.ts` | Set `APP_VERSION = "2.0.0"`. |
| `apps/www/src/data/releases.ts` | Keep the 1.0.15 scroll entry. Add the 2.0.0 entry above it. Keep the Moments rename in older entries. |
| `apps/www/public/updates/android.json` | Keep the 1.0.15 manifest for now. The publish script replaces it for 2.0.0. |

After the rebase:

- Local `main` = 1.0.15 (`83dbba2`).
- `v2-work` = 1.0.15 + all local work.
- `backup/v2-pre-rebase` = untouched copy of the original work.
- When 2.0.0 is ready, fast-forward `main` to the release commit and push, or push `v2-work:main`.

If a step goes wrong, recover from `backup/v2-pre-rebase`; no work is lost.

## 4. Prepare the 2.0.0 release

1. Version numbers:
   - `apps/mobile/app.json`: `"version": "2.0.0"`, `"versionCode": 23`.
   - `apps/www/src/lib/constants.ts`: `APP_VERSION = "2.0.0"`.
   - `apps/www/src/data/releases.ts`: add the 2.0.0 entry at the top: Moments, home header, precise seek, boost, filters, sticky episode header, photo viewer, settings search, theme follow. 1.0.15 entry stays.
2. Check old shared Clips links (`/clip/<token>`): the route is deleted in the local work. Confirm that old links still open, or add a redirect to `/moment/<token>`.
3. Confirm `node_modules/react-native-video` has the boost code from `apps/mobile/patches/react-native-video@6.19.2.patch`. If not, apply the patch or reinstall. Do not rely on the local `node_modules` copy alone.
4. Squash the WIP commit into one release commit when ready:
   ```bash
   git switch v2-work
   git reset --soft main
   git commit -m "Release Cue 2.0.0"
   ```

## 5. Checks before building

Run in the release worktree/branch:

```bash
bun run format
bun run lint
bun scripts/guardrails.ts --strict   # file limit is 150 lines; split files if needed
bun run typecheck                    # mobile and site
bun run test                         # mobile (174 old tests + new) and site (23 old + new)
```

All checks must pass. Also scan the diff for debug logs, secrets, or `TODO` markers before commit.

## 6. Build 2.0.0

Use a clean worktree on `v2-work`, not the main folder.

1. Create worktree: `git worktree add .release-2.0.0 v2-work`.
2. Add build inputs that are ignored by git:
   - Link `node_modules` from the main folder (node_modules is 19 GB; do not reinstall if disk is tight).
   - Copy generated type files: `apps/mobile/uniwind-types.d.ts`, `apps/mobile/expo-env.d.ts`.
   - Copy or rebuild `apps/mobile/modules/torrent-daemon/android/libs/daemon.aar` (and `daemon-sources.jar`). Run `bun run --cwd apps/mobile build:go` so it has arm64-v8a and x86_64; copy the result if Go fails.
3. Check disk space: need about 8 GB free. Clean old build outputs first if needed.
4. Build:
   ```bash
   ANDROID_HOME=/opt/android-sdk bun run --cwd apps/mobile build:mobile
   ```
   This runs `expo prebuild --clean` and `assembleRelease`. Run it in the background; it takes about 30 minutes.
5. Output: four APKs in `apps/mobile/android/app/build/outputs/apk/release/`.

## 7. Verify before publishing

- `aapt2` on all four APKs: versionName `2.0.0`, versionCode `23`, correct native-code list, `MODIFY_AUDIO_SETTINGS` present, `libgojni.so` in arm64 and x86_64 builds.
- Install `app-x86_64-release.apk` on the emulator with `adb install -r` (keep data and onboarding skip).
- Check:
  - Moments tab and name (no Clips left).
  - Home header with the larger logo and new bottom bar.
  - Scroll fix still works: Library/Discover show content and scroll.
  - Player: precise seek filmstrip, boost warning sheet, moment sheet (may need a local video file).
  - Search filter sheet, sticky episode header, photo viewer, settings search, theme follow.
  - No app errors in logcat.
- The emulator has no TMDB key, so Discover shows the error state and many TMDB screens show limited data. Use Library/Cues and local files where possible.

## 8. Publish 2.0.0

1. In the release worktree, write the manifest and copy the four APKs:
   ```bash
   UPDATE_NOTES="Moments, precise seek, new home header, photo viewer, filters, settings search, theme follow, scroll fix." bun run publish:android
   ```
   Notes are split on `|` into separate bullets. Write the full release notes before this step.
2. Check `apps/www/public/updates/android.json`: version `2.0.0`, versionCode `23`, URLs point to `.../releases/download/v2.0.0/...`, sha256 values match the APKs.
3. Commit the release: version bumps, release notes entry, manifest, and all version 2 source work. Message: `Release Cue 2.0.0`. Push `v2-work:main` (fast-forward) and push tag `v2.0.0`.
4. Create the GitHub release in the background (uploads took more than 4 minutes for 1.0.15; upload in the background and wait for the exit code):
   ```bash
   gh release create v2.0.0 app-arm64-v8a-release.apk app-armeabi-v7a-release.apk app-x86_64-release.apk app-universal-release.apk --title "Cue 2.0.0" --notes-file <notes.md>
   ```
   If the upload is interrupted, delete the empty draft release and retry in the background.
5. Verify:
   - `gh release view v2.0.0` shows all 4 assets as uploaded and the release is Latest.
   - `gh api repos/karume-labs/cue/releases/latest` shows `v2.0.0`.
   - `https://cue.karume.one/updates/android.json` shows version `2.0.0`, versionCode `23`, and all 4 sha256 values match (Vercel deploys from the `main` push).
6. Cleanup: remove the `.release-2.0.0` worktree and branch after release, remove temp files, keep `node_modules/react-native-video` patched in the main folder, and leave the local main worktree at the release commit.

## 9. Decisions to confirm before starting

- Version number: assumes `2.0.0` with versionCode `23`. Say if you want another number (for example `2.0` or `1.1.0`).
- Include `with-localhost-cleartext.ts`, `build-daemon.sh`, and `--all-arch` in the release commit (dev/build tooling, no app UI change), or leave them out.
- Old `/clip/` shared links: keep a redirect or accept that they change to `/moment/`.
- Keep this plan file out of the release commit.
