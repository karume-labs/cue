# Icon-button help

Long press an icon button to show its label for 5 seconds. Tap the label to open the help dialog. The shared pieces are `HelpProvider` (label and dialog), `HelpTouchable` (wrapper for `TouchableOpacity`), `useHelpPress` (shared press logic) and `Button` with a `help` prop. Names and descriptions live in `catalog.ts`.

To add help to a new icon button: add an entry to `catalog.ts`, then use `<HelpTouchable help={HELP.entry} ...>` instead of `<TouchableOpacity>`, or `<Button help={HELP.entry} ...>`. Keep the label and description true to the current state (for example `HELP.playerPlayPause(isPlaying)`).

Open a screen reader's custom actions on any wrapped button and choose "What does this do?" to open the dialog directly.

## Coverage checklist

Every wrapped icon button is listed below (96 controls in 43 files). `[x]` means the control has the shared long-press label and help dialog. When no `accessibilityLabel` is shown, the wrapper uses the help label.

### `src/app/(tabs)/clips.tsx`

- [x] line 449: `HELP.clipSave(saving)` — accessibility label: `saving ? "Saving to your device" : "Save to device"`
- [x] line 473: `HELP.clipShare` — accessibility label: `Share clip`
- [x] line 483: `HELP.clipCategory(categoryName)` — accessibility label: `categoryName ? `Category: ${categoryName}` : "Add a category"`
- [x] line 499: `HELP.clipDelete` — accessibility label: `Delete clip`

### `src/app/(tabs)/discover.tsx`

- [x] line 160: `HELP.discoverHistory` — accessibility label: `Watch history`

### `src/app/(tabs)/downloads.tsx`

- [x] line 210: `HELP.downloadSettings` — accessibility label: `Download settings`

### `src/app/(tabs)/settings/about.tsx`

- [x] line 70: `HELP.back`

### `src/app/(tabs)/settings/attributions.tsx`

- [x] line 59: `HELP.back` — accessibility label: `Back`

### `src/app/(tabs)/settings/storage.tsx`

- [x] line 68: `HELP.back`

### `src/app/continue-watching.tsx`

- [x] line 28: `HELP.back` — accessibility label: `Back`

### `src/app/cues.tsx`

- [x] line 54: `HELP.back` — accessibility label: `Back`

### `src/app/history.tsx`

- [x] line 234: `HELP.back` — accessibility label: `Back`
- [x] line 809: `HELP.historyResume` — accessibility label: ``Resume ${accessibilityTitle}``
- [x] line 831: `HELP.historyWatched` — accessibility label: ``Mark ${accessibilityTitle} as watched``
- [x] line 846: `HELP.historyDelete` — accessibility label: ``Delete ${accessibilityTitle} from watch history``
- [x] line 977: `HELP.historyResume` — accessibility label: `item.episode ? `Resume ${item.movie.title} ${item.episode.label}` : `Resume ${item.movie.title}``
- [x] line 1003: `HELP.historyWatched` — accessibility label: ``Mark ${item.movie.title} as watched``
- [x] line 1018: `HELP.historyDelete` — accessibility label: ``Delete ${item.movie.title} from watch history``

### `src/app/media/[type]/[id].tsx`

- [x] line 201: `HELP.back`
- [x] line 215: `HELP.detailShare` — accessibility label: ``Share ${movie.title}``
- [x] line 231: `HELP.detailBookmark(isBookmarked)` — accessibility label: `isBookmarked ? "Remove from library" : "Save to library"`

### `src/app/media/[type]/[id]/season/[season].tsx`

- [x] line 181: `HELP.back`

### `src/app/media/[type]/[id]/sources.tsx`

- [x] line 242: `HELP.back`
- [x] line 291: `HELP.sourcesClearTarget`

### `src/app/playlist/[id].tsx`

- [x] line 40: `HELP.back`
- [x] line 54: `HELP.playlistDelete` — accessibility label: `Delete playlist`

### `src/app/playlists.tsx`

- [x] line 31: `HELP.back`
- [x] line 103: `HELP.playlistDelete` — accessibility label: ``Delete ${item.name}``

### `src/app/reel.tsx`

- [x] line 338: `HELP.reelClose` — accessibility label: `Close the reel`

### `src/app/similar/[type]/[id].tsx`

- [x] line 65: `HELP.back` — accessibility label: `Back`

### `src/components/core/FilterBottomSheetButton.tsx`

- [x] line 137: `HELP.filterCatalog`

### `src/components/core/MovieCard.tsx`

- [x] line 272: `HELP.movieBookmark(isBookmarked)`
- [x] line 334: `HELP.movieDownload(isOffline)` — accessibility label: `isOffline ? "Saved" : "Download"`
- [x] line 351: `HELP.movieWatch({
                isResolving,
                isOffline,
                isResume: Boolean(
                  (resumeTarget && movie.mediaType === "tv") || isInProgress,
                ),
              })` — accessibility label: `isResolving ? "Loading" : isOffline ? "Play" : (resumeTarget && movie.mediaType === "tv") || isInProgress ? "Resume" : "Watch"`

### `src/features/clips/CategorySheet.tsx`

- [x] line 121: `HELP.categoryEdit(editing)` — accessibility label: `editing ? "Done editing categories" : "Edit categories"`
- [x] line 207: `HELP.categoryDelete` — accessibility label: ``Delete category ${category.name}``

### `src/features/clips/components/ClipsFilterButton.tsx`

- [x] line 125: `HELP.filterClips` — accessibility label: `Filter clips`

### `src/features/credits/components/CreditLine.tsx`

- [x] line 89: `HELP.creditDismiss` — accessibility label: `Hide this credit`
- [x] line 174: `HELP.creditDismiss` — accessibility label: `Hide this credit`

### `src/features/downloads/components/DownloadSettingsSheet.tsx`

- [x] line 169: `HELP.removeReminder` — accessibility label: ``Remove reminder for ${movie.title}``

### `src/features/downloads/components/MovieDownloadCard.tsx`

- [x] line 162: `HELP.downloadSaveGallery` — accessibility label: `Save to gallery`
- [x] line 183: `HELP.downloadRemove` — accessibility label: `Remove this download`
- [x] line 215: `HELP.downloadPauseResume(isPaused)` — accessibility label: `isPaused ? "Resume download" : "Pause download"`
- [x] line 235: `HELP.downloadRemove` — accessibility label: `Remove this download`

### `src/features/history/components/HistoryFilterButton.tsx`

- [x] line 113: `HELP.filterHistory` — accessibility label: `Filter watch history`

### `src/features/media/components/EpisodeRow.tsx`

- [x] line 127: `HELP.episodeWatched(Boolean(watched))` — accessibility label: `watched ? `Mark episode ${episode.episodeNumber} as unwatched` : `Mark episode ${episode.episodeNumber} as watched``
- [x] line 152: `HELP.episodeMore` — accessibility label: ``More actions for episode ${episode.episodeNumber}``
- [x] line 171: `HELP.episodePlay(Boolean(notAired))` — accessibility label: `notAired ? `Episode ${episode.episodeNumber} has not aired yet` : `Play episode ${episode.episodeNumber}``

### `src/features/media/components/EpisodesSearchToolbar.tsx`

- [x] line 110: `HELP.filterEpisodes` — accessibility label: `Filter episodes`

### `src/features/media/components/MediaDetailError.tsx`

- [x] line 31: `HELP.back` — accessibility label: `Go back`

### `src/features/media/components/MediaDetailSkeleton.tsx`

- [x] line 40: `HELP.back` — accessibility label: `Go back`

### `src/features/media/components/TorrentFilterButton.tsx`

- [x] line 106: `HELP.filterSources` — accessibility label: `Filter sources`

### `src/features/media/components/TorrentRow.tsx`

- [x] line 82: `HELP.torrentSeason` — accessibility label: ``View Season ${torrent.season} episodes``

### `src/features/player/components/CastOverlay.tsx`

- [x] line 42: `HELP.castStop` — accessibility label: `Stop casting`
- [x] line 58: `HELP.castMute(muted)` — accessibility label: `muted ? "Unmute cast volume" : "Mute cast volume"`

### `src/features/player/components/PhotoSheet.tsx`

- [x] line 356: `HELP.photoSmaller` — accessibility label: `Smaller subtitle`
- [x] line 368: `HELP.photoBigger` — accessibility label: `Bigger subtitle`
- [x] line 435: `HELP.photoMoveDown` — accessibility label: `Move subtitles down`
- [x] line 452: `HELP.photoMoveUp` — accessibility label: `Move subtitles up`

### `src/features/player/components/PlayerControls.tsx`

- [x] line 238: `HELP.playerBack` — accessibility label: `Back`
- [x] line 263: `HELP.playerCast` — accessibility label: `Cast to a TV`
- [x] line 277: `HELP.playerPip` — accessibility label: `Picture in picture`
- [x] line 288: `HELP.playerSpeed(rate)` — accessibility label: ``Playback speed ${rate} times``
- [x] line 302: `HELP.playerEpisodes` — accessibility label: `Episodes`
- [x] line 313: `HELP.playerLock(locked)` — accessibility label: `locked ? "Unlock taps and gestures" : "Lock taps and gestures"`
- [x] line 348: `HELP.playerClip` — accessibility label: `Clip this moment`
- [x] line 359: `HELP.playerFit(isFill)` — accessibility label: `isFill ? "Fit video in the screen" : "Fill the screen"`
- [x] line 375: `HELP.playerSubtitles` — accessibility label: `Subtitles`
- [x] line 393: `HELP.playerReplay` — accessibility label: `Watch again`
- [x] line 407: `HELP.playerPlayPause(isPlaying)` — accessibility label: `isPlaying ? "Pause" : "Play"`
- [x] line 442: `HELP.playerPrevClip` — accessibility label: `Previous clip`
- [x] line 451: `HELP.playerNextClip` — accessibility label: `Next clip`
- [x] line 462: `HELP.playerTime(showRemaining)` — accessibility label: `showRemaining ? "Show total time" : "Show time left"`

### `src/features/player/components/RecordingPill.tsx`

- [x] line 50: `HELP.recordingOpen` — accessibility label: ``Open the recording, ${formatTime(elapsed)} so far``
- [x] line 67: `HELP.recordingPlayPause(paused)` — accessibility label: `paused ? "Resume the recording" : "Pause the recording"`
- [x] line 82: `HELP.recordingStop` — accessibility label: `Stop the recording and open the clip`
- [x] line 91: `HELP.recordingDiscard` — accessibility label: `Discard the recording`
- [x] line 103: `HELP.recordingExpand(expanded)` — accessibility label: `expanded ? "Hide the recording controls" : "Show the recording controls"`

### `src/features/player/components/SubtitleSheet.tsx`

- [x] line 165: `HELP.subtitleEarlier` — accessibility label: `Show subtitles earlier`
- [x] line 186: `HELP.subtitleLater`
- [x] line 204: `HELP.subtitleMoveDown` — accessibility label: `Move subtitles down`
- [x] line 223: `HELP.subtitleMoveUp` — accessibility label: `Move subtitles up`

### `src/features/player/components/UpNextCard.tsx`

- [x] line 31: `HELP.upNextClose` — accessibility label: `Close Up Next`

### `src/features/playlists/components/PlaylistEpisodeRow.tsx`

- [x] line 75: `HELP.playlistRemoveEpisode` — accessibility label: ``Remove ${item.episode.fileName}``

### `src/features/reels/ReelSlide.tsx`

- [x] line 266: `HELP.reelShare` — accessibility label: `Share this clip`
- [x] line 276: `HELP.reelLike(entry.liked)` — accessibility label: `entry.liked ? "Remove from liked" : "Like this moment"`
- [x] line 294: `HELP.reelSave(saved)` — accessibility label: `saved ? "Clip saved" : "Save the clip"`
- [x] line 314: `HELP.reelOpenPlayer` — accessibility label: `Open in the player`

### `src/features/search/RecentSearchBadges.tsx`

- [x] line 48: `HELP.recentRemove` — accessibility label: ``Remove ${recent} from search history``

### `src/features/search/SearchField.tsx`

- [x] line 52: `HELP.searchClear` — accessibility label: `Clear search`

### `src/features/search/SearchFilterButton.tsx`

- [x] line 81: `HELP.filterSearch` — accessibility label: `Filter search results`

### `src/features/settings/components/SubtitlePreferencesSheet.tsx`

- [x] line 78: `HELP.prefsFontDown` — accessibility label: `Smaller subtitle`
- [x] line 103: `HELP.prefsFontUp`
- [x] line 175: `HELP.prefsMoveDown` — accessibility label: `Move subtitles down`
- [x] line 200: `HELP.prefsMoveUp` — accessibility label: `Move subtitles up`

### `src/features/shared/components/OfflineBanner.tsx`

- [x] line 81: `HELP.offlineDismiss` — accessibility label: `Dismiss the offline notice`

## Scope notes

- Image and title tap targets that are not icon buttons were left alone: clip and history thumbnails, `MediaInfo` poster rows, and the Subtitle Preferences colour swatches.
- Icon-and-text buttons (for example Play, Apply, Reset and sheet choices) keep their visible labels; help was also added to the player speed and time buttons, the cast stop button and the recording pill controls.
- No icon button had a competing long-press action. Long press on a movie card or media row still opens the Cue menu, and long press on the player picture still starts the seek gesture; those are not icon buttons and were preserved.
