# Icon-button help

Long press an icon button to show its label for 5 seconds. Tap the label to open the help dialog. The shared pieces are `HelpProvider` (label and dialog), `HelpTouchable` (wrapper for `TouchableOpacity`), `useHelpPress` (shared press logic) and `Button` with a `help` prop. Names and descriptions live in `catalog.ts`.

To add help to a new icon button: add an entry to `catalog.ts`, then use `<HelpTouchable help={HELP.entry} ...>` instead of `<TouchableOpacity>`, or `<Button help={HELP.entry} ...>`. Keep the label and description true to the current state (for example `HELP.playerPlayPause(isPlaying)`).

Open a screen reader's custom actions on any wrapped button and choose "What does this do?" to open the dialog directly.

## Coverage checklist


### `src/app/(tabs)/discover.tsx`

- [x] line 176: `HELP.discoverHistory` — accessibility label: `Watch history`

### `src/app/(tabs)/downloads.tsx`

- [x] line 253: `HELP.downloadSettings` — accessibility label: `Download settings`

### `src/app/(tabs)/library.tsx`

- [x] line 189: `HELP.playFileFromDevice` — accessibility label: `Import and play a file from this device`
- [x] line 220: `HELP.downloadSettings` — accessibility label: `Download settings`

### `src/app/(tabs)/settings/about.tsx`

- [x] line 77: `HELP.back`

### `src/app/(tabs)/settings/attributions.tsx`

- [x] line 59: `HELP.back` — accessibility label: `Back`

### `src/app/(tabs)/settings/storage.tsx`

- [x] line 69: `HELP.back`

### `src/app/continue-watching.tsx`

- [x] line 29: `HELP.back` — accessibility label: `Back`

### `src/app/cues.tsx`

- [x] line 58: `HELP.back` — accessibility label: `Back`

### `src/app/liked.tsx`

- [x] line 29: `HELP.back` — accessibility label: `Back`

### `src/app/media/[type]/[id].tsx`

- [x] line 368: `HELP.back`
- [x] line 387: `HELP.detailShare` — accessibility label: `` `Share ${movie.title}` ``
- [x] line 410: `HELP.detailBookmark(isBookmarked)` — accessibility label: `isBookmarked ? "Remove from library" : "Save to library"`
- [x] line 427: `HELP.detailLike(isLiked)` — accessibility label: `` isLiked ? `Unlike ${movie.title}` : `Like ${movie.title}` ``

### `src/app/media/[type]/[id]/season/[season].tsx`

- [x] line 190: `HELP.back`

### `src/app/media/[type]/[id]/sources.tsx`

- [x] line 262: `HELP.back`
- [x] line 312: `HELP.sourcesClearTarget`

### `src/app/playlist/[id].tsx`

- [x] line 45: `HELP.back`
- [x] line 59: `HELP.playlistDelete` — accessibility label: `Delete playlist`

### `src/app/playlists.tsx`

- [x] line 35: `HELP.back`
- [x] line 107: `HELP.playlistDelete` — accessibility label: `` `Delete ${item.name}` ``

### `src/app/reel.tsx`

- [x] line 375: `HELP.reelClose` — accessibility label: `Close the reel`

### `src/app/similar/[type]/[id].tsx`

- [x] line 66: `HELP.back` — accessibility label: `Back`

### `src/components/core/FilterBottomSheetButton.tsx`

- [x] line 137: `HELP.filterCatalog`

### `src/components/core/MovieCard.tsx`

- [x] line 336: `HELP.continueRemove` — accessibility label: `` `Remove ${movie.title} from Continue Watching` ``
- [x] line 377: `HELP.movieBookmark(isBookmarked)`
- [x] line 394: `HELP.movieLike(isLiked)`
- [x] line 467: `HELP.movieDownload(isOffline)` — accessibility label: `isOffline ? "Saved" : "Download"`
- [x] line 484: `HELP.movieWatch({
                isResolving,
                isOffline,
                isResume: Boolean(
                  (resumeTarget && movie.mediaType === "tv") || isInProgress,
                ),
              })` — accessibility label: `isResolving ? "Loading" : isOffline ? "Play" : (resumeTarget && movie.mediaType === "tv") || isInProgress ? "Resume" : "Watch"`

### `src/features/moments/CategorySheet.tsx`

- [x] line 154: `HELP.categoryEdit(editing)` — accessibility label: `editing ? "Done editing categories" : "Edit categories"`
- [x] line 250: `HELP.categoryDelete` — accessibility label: `` `Delete category ${category.name}` ``

### `src/features/moments/components/MomentCard.tsx`

- [x] line 109: `HELP.momentPlay(isPhoto)` — accessibility label: `isPhoto ? "Open photo" : "Play moment"`
- [x] line 122: `HELP.momentMore` — accessibility label: `` `More actions for ${moment.title}` ``

### `src/features/moments/components/MomentsFilterButton.tsx`

- [x] line 125: `HELP.filterMoments` — accessibility label: `Filter moments`

### `src/features/credits/components/CreditLine.tsx`

- [x] line 92: `HELP.creditDismiss` — accessibility label: `Hide this credit`
- [x] line 177: `HELP.creditDismiss` — accessibility label: `Hide this credit`

### `src/features/downloads/components/DownloadSettingsSheet.tsx`

- [x] line 188: `HELP.removeReminder` — accessibility label: `` `Remove reminder for ${movie.title}` ``

### `src/features/downloads/components/MovieDownloadCard.tsx`

- [x] line 96: `HELP.downloadRemove` — accessibility label: `Remove this download`
- [x] line 109: `HELP.downloadSaveGallery` — accessibility label: `Save to gallery`
- [x] line 159: `HELP.downloadRemove` — accessibility label: `Remove this download`
- [x] line 171: `HELP.downloadPauseResume(isPaused)` — accessibility label: `isPaused ? "Resume download" : "Pause download"`

### `src/features/history/components/HistoryFilterButton.tsx`

- [x] line 113: `HELP.filterHistory` — accessibility label: `Filter watch history`

### `src/features/history/components/HistoryItemActions.tsx`

- [x] line 37: `HELP.historyResume` — accessibility label: `` `Resume ${accessibilityTitle}` ``
- [x] line 55: `HELP.historyWatched` — accessibility label: `` `Mark ${accessibilityTitle} as watched` ``
- [x] line 66: `HELP.historyDelete` — accessibility label: `` `Delete ${accessibilityTitle} from watch history` ``

### `src/features/history/components/HistoryTopBar.tsx`

- [x] line 28: `HELP.back` — accessibility label: `Back`

### `src/features/media/components/EpisodeRow.tsx`

- [x] line 153: `HELP.episodePlay(Boolean(notAired))` — accessibility label: `` notAired ? `Episode ${episode.episodeNumber} has not aired yet` : `Play episode ${episode.episodeNumber}` ``
- [x] line 174: `HELP.episodeWatched(Boolean(watched))` — accessibility label: `` watched ? `Mark episode ${episode.episodeNumber} as unwatched` : `Mark episode ${episode.episodeNumber} as watched` ``
- [x] line 199: `HELP.episodeMore` — accessibility label: `` `More actions for episode ${episode.episodeNumber}` ``

### `src/features/media/components/EpisodesSearchToolbar.tsx`

- [x] line 105: `HELP.filterEpisodes` — accessibility label: `Filter episodes`

### `src/features/media/components/MediaDetailError.tsx`

- [x] line 35: `HELP.back` — accessibility label: `Go back`

### `src/features/media/components/MediaDetailSkeleton.tsx`

- [x] line 62: `HELP.back` — accessibility label: `Go back`

### `src/features/media/components/TorrentFilterButton.tsx`

- [x] line 101: `HELP.filterSources` — accessibility label: `Filter sources`

### `src/features/media/components/TorrentRow.tsx`

- [x] line 93: `HELP.torrentSeason` — accessibility label: `` `View Season ${seasonNumber} episodes` `` when enabled, `View season episodes` when disabled

### `src/features/player/components/CastOverlay.tsx`

- [x] line 44: `HELP.castStop` — accessibility label: `Stop casting`
- [x] line 60: `HELP.castMute(muted)` — accessibility label: `muted ? "Unmute cast volume" : "Mute cast volume"`

### `src/features/player/components/PhotoSheet.tsx`

- [x] line 363: `HELP.photoSmaller` — accessibility label: `Smaller subtitle`
- [x] line 375: `HELP.photoBigger` — accessibility label: `Bigger subtitle`
- [x] line 443: `HELP.photoMoveDown` — accessibility label: `Move subtitles down`
- [x] line 460: `HELP.photoMoveUp` — accessibility label: `Move subtitles up`

### `src/features/player/components/PlayerCenterButton.tsx`

- [x] line 32: `HELP.playerReplay` — accessibility label: `Watch again`
- [x] line 47: `HELP.playerPlayPause(isPlaying)` — accessibility label: `isPlaying ? "Pause" : "Play"`

### `src/features/player/components/PlayerTimeRow.tsx`

- [x] line 51: `HELP.playerPrevMoment` — accessibility label: `Previous moment`
- [x] line 68: `HELP.playerNextMoment` — accessibility label: `Next moment`
- [x] line 80: `HELP.playerTime(showRemaining)` — accessibility label: `showRemaining ? "Show total time" : "Show time left"`

### `src/features/player/components/PlayerTopBar.tsx`

- [x] line 36: `HELP.playerBack` — accessibility label: `Back`

### `src/features/player/components/PlayerTopBarPrimaryButtons.tsx`

- [x] line 47: `HELP.playerCast` — accessibility label: `Cast to a TV`
- [x] line 58: `HELP.playerPip` — accessibility label: `Picture in picture`
- [x] line 69: `HELP.playerSpeed(rate)` — accessibility label: `` `Playback speed ${rate} times` ``
- [x] line 83: `HELP.playerEpisodes` — accessibility label: `Episodes`
- [x] line 94: `HELP.playerLock(locked)` — accessibility label: `locked ? "Unlock taps and gestures" : "Lock taps and gestures"`

### `src/features/player/components/PlayerTopBarSideButtons.tsx`

- [x] line 36: `HELP.playerMoment` — accessibility label: `Mark this moment`
- [x] line 47: `HELP.playerFit(isFill)` — accessibility label: `isFill ? "Fit video in the screen" : "Fill the screen"`
- [x] line 63: `HELP.playerSubtitles` — accessibility label: `Subtitles`
- [x] line 76: `HELP.playerReels` — accessibility label: `Reels view`

### `src/features/player/components/RecordingPill.tsx`

- [x] line 52: `HELP.recordingOpen` — accessibility label: `` `Open the recording, ${formatTime(elapsed)} so far` ``
- [x] line 69: `HELP.recordingPlayPause(paused)` — accessibility label: `paused ? "Resume the recording" : "Pause the recording"`
- [x] line 84: `HELP.recordingDiscard` — accessibility label: `Discard the recording`
- [x] line 93: `HELP.recordingStop` — accessibility label: `Stop the recording and open the moment`
- [x] line 105: `HELP.recordingExpand(expanded)` — accessibility label: `expanded ? "Hide the recording controls" : "Show the recording controls"`

### `src/features/player/components/SubtitleSheet.tsx`

- [x] line 188: `HELP.subtitleEarlier` — accessibility label: `Show subtitles earlier`
- [x] line 209: `HELP.subtitleLater`
- [x] line 227: `HELP.subtitleMoveDown` — accessibility label: `Move subtitles down`
- [x] line 246: `HELP.subtitleMoveUp` — accessibility label: `Move subtitles up`

### `src/features/player/components/UpNextCard.tsx`

- [x] line 33: `HELP.upNextClose` — accessibility label: `Close Up Next`

### `src/features/playlists/components/PlaylistEpisodeRow.tsx`

- [x] line 73: `HELP.playlistRemoveEpisode` — accessibility label: `` `Remove ${item.episode.fileName}` ``

### `src/features/reels/ReelSlide.tsx`

- [x] line 256: `HELP.reelWatchFull` — accessibility label: `fullLabel`
- [x] line 336: `HELP.reelShare` — accessibility label: `Share this moment`
- [x] line 346: `HELP.reelLike(entry.liked)` — accessibility label: `entry.liked ? "Remove from liked" : "Like this moment"`
- [x] line 364: `HELP.reelSave(saved)` — accessibility label: `saved ? "Moment saved" : "Save the moment"`
- [x] line 384: `HELP.reelOpenPlayer` — accessibility label: `Open in the player`

### `src/features/search/SearchField.tsx`

- [x] line 54: `HELP.searchClear` — accessibility label: `Clear search`

### `src/features/settings/components/SubtitlePreferencesSheet.tsx`

- [x] line 82: `HELP.prefsFontDown` — accessibility label: `Smaller subtitle`
- [x] line 107: `HELP.prefsFontUp`
- [x] line 179: `HELP.prefsMoveDown` — accessibility label: `Move subtitles down`
- [x] line 204: `HELP.prefsMoveUp` — accessibility label: `Move subtitles up`

### `src/features/shared/components/OfflineBanner.tsx`

- [x] line 61: `HELP.offlineDismiss` — accessibility label: `Dismiss the offline notice`
## Scope notes

- Image and title tap targets that are not icon buttons were left alone: moment and history thumbnails, `MediaInfo` poster rows, and the Subtitle Preferences colour swatches.
- Icon-and-text buttons (for example Play, Apply, Reset and sheet choices) keep their visible labels; help was also added to the player speed and time buttons, the cast stop button and the recording pill controls.
- No icon button had a competing long-press action. Long press on a movie card or media row still opens the Cue menu, and long press on the player picture still starts the seek gesture; those are not icon buttons and were preserved.
