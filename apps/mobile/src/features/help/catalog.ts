import type { HelpContent } from "./types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

// One list of names and plain-word descriptions for the app's icon buttons.
// Each entry says what the button does now, including its states and any
// gesture that changes it. Long press any icon button to show its label.
export const HELP = {
  // Shared headers
  back: help(
    "Back",
    "Leaves this screen and returns to the previous one. If you opened this screen from a link or a notification, Back returns to the screen before it.",
  ),

  // Player: top bar
  playerBack: help(
    "Back",
    "Leaves the player and goes back to the screen before it. Cue saves your place first, stops casting and any stream that belongs to this playback, and turns the phone back to portrait.",
  ),
  playerCast: help(
    "Cast to a TV",
    "Opens the list of TVs on your Wi-Fi. Pick a TV to send this video to it; the phone then controls playback. This button appears only when a TV can be reached.",
  ),
  playerPip: help(
    "Picture in picture",
    "Shrinks the video into a small floating window. The video keeps playing while you use other apps. Tap the small window to come back to the player.",
  ),
  playerSpeed: (rate: number) =>
    help(
      `Playback speed ${rate}x`,
      "Changes the playback speed each time you tap. The speed goes 1x, 1.25x, 1.5x, 2x, then back to 1x. The current speed is shown on the button. Hidden when the video ends.",
    ),
  playerEpisodes: help(
    "Episodes",
    "Pauses the video and opens the episode list. Pick a season and an episode to switch to it. Shown only for TV shows and only before the video ends.",
  ),
  playerLock: (locked: boolean) =>
    help(
      locked ? "Unlock controls" : "Lock controls",
      locked
        ? "Unlocks the picture so taps, swipes, pinches and double taps work again. Tap once to unlock."
        : "Locks the picture so taps, swipes, pinches and double taps do nothing. The controls stay on screen while locked. Tap again to unlock them.",
    ),
  playerClip: help(
    "Clip this moment",
    "Opens the Clip editor with the current moment as the start. Let the video play or set the end, then keep the note, save a photo or export a short clip. The video keeps playing behind the sheet. Hidden when the video ends.",
  ),
  playerFit: (isFill: boolean) =>
    help(
      isFill ? "Fit to screen" : "Fill screen",
      isFill
        ? "Shows the whole frame and adds black bars when the video has a different shape. You can also pinch the picture to switch between Fit and Fill. Cue remembers the choice for the next video."
        : "Crops the edges so the picture fills every corner of the screen. You can also pinch the picture to switch between Fit and Fill. Cue remembers the choice for the next video.",
    ),
  playerSubtitles: help(
    "Subtitles",
    "Pauses the video and opens the subtitle sheet. Pick a track, turn subtitles on or off, fix the sync delay and move the text up or down. Press Play to continue watching with the new choice.",
  ),

  // Player: centre
  playerPlayPause: (isPlaying: boolean) =>
    help(
      isPlaying ? "Pause" : "Play",
      isPlaying
        ? "Pauses the video. Tap again to resume from the same moment. Double-tapping the middle of the picture does the same. A single tap on the picture hides or shows the controls."
        : "Resumes the video from where you stopped. Tap again to pause. Double-tapping the middle of the picture does the same. A single tap on the picture hides or shows the controls.",
    ),
  playerReplay: help(
    "Watch again",
    "Starts the video again from the beginning and plays it. The Up Next card comes back when the video reaches the end.",
  ),

  // Player: bottom bar
  playerPrevClip: help(
    "Previous clip",
    "Jumps back to the start of the clip marker before the current time. Shown only when this episode has clip markers. The markers sit above the seek bar.",
  ),
  playerNextClip: help(
    "Next clip",
    "Jumps forward to the start of the next clip marker. Shown only when this episode has clip markers. The markers sit above the seek bar.",
  ),
  playerTime: (showRemaining: boolean) =>
    help(
      showRemaining ? "Show total time" : "Show time left",
      showRemaining
        ? "Shows the total length of the video instead of the time left. Tap again to go back to the countdown. While you drag the seek bar, this clock follows your finger."
        : "Shows the time left in the video instead of the total length. Tap again to see the total. While you drag the seek bar, this clock follows your finger.",
    ),

  // Player: cast overlay
  castStop: help(
    "Stop casting",
    "Stops sending the video to the TV and plays it on this phone again from the same moment. The TV stops the video.",
  ),
  castMute: (muted: boolean) =>
    help(
      muted ? "Unmute TV volume" : "Mute TV volume",
      muted
        ? "Turns the sound on the TV back on. The slider beside this button sets the TV volume."
        : "Mutes the sound on the TV you are casting to. It does not change the phone's own volume. The slider beside this button sets the TV volume.",
    ),

  // Player: recording pill
  recordingOpen: help(
    "Open the recording",
    "Opens the Clip sheet for the recording that is running. There you can write a note, mark the end, save the moment or export the clip. The recording stays live until you stop it or discard it.",
  ),
  recordingPlayPause: (paused: boolean) =>
    help(
      paused ? "Resume recording" : "Pause recording",
      paused
        ? "Plays the video again, which also lets the recording continue. The recording moves forward only while the video plays."
        : "Pauses the video, which also pauses the recording. Play the video to continue recording.",
    ),
  recordingStop: help(
    "Stop recording",
    "Sets the end of the clip at the current moment and opens the Clip sheet. From there you can keep the note, save a photo or export a short clip.",
  ),
  recordingDiscard: help(
    "Discard recording",
    "Throws away the clip range that is being recorded. Cue asks you to confirm first.",
  ),
  recordingExpand: (expanded: boolean) =>
    help(
      expanded ? "Hide recording controls" : "Show recording controls",
      expanded
        ? "Hides the pause, stop and discard buttons. The recording keeps running while they are hidden; tap the arrow again to show them."
        : "Shows the pause, stop and discard buttons for the recording. Tap the arrow again to hide them while the recording keeps running.",
    ),

  // Player: Up Next card
  upNextClose: help(
    "Close Up Next",
    "Hides the Up Next card and stops it from starting the next episode by itself. This episode then ends on this screen; you can still pick the next episode from Episodes. The card comes back if you replay this episode.",
  ),

  // Credits at rest
  creditDismiss: help(
    "Hide this credit",
    "Hides this card about the developer's other projects for now. It can come back after the hidden period ends. Turn all credit cards off in Settings, About, Karume Labs, Credits at rest.",
  ),
  // Clips list
  clipSave: help(
    "Save to device",
    "Copies this clip or photo into your device gallery so other apps can open it. While the copy runs, a spinner replaces the button icon. Once the file is in your gallery, a tick replaces this button.",
  ),
  clipEdit: help(
    "Edit clip",
    "Opens the clip editor. Change the start and end time with the step buttons, or change the note, then press Save changes. A saved video file is not cut again; the new times apply when the moment plays from its source.",
  ),
  clipShare: help(
    "Share clip",
    "Opens the system share sheet for this clip. The message carries its title, note and a Cue web link that plays the clip in a browser.",
  ),
  clipCategory: (categoryName?: string) =>
    help(
      categoryName ? `Category: ${categoryName}` : "Add a category",
      categoryName
        ? `Opens the category list for this clip. The current category is ${categoryName}. Pick another category, clear it, or make a new one.`
        : "Opens the category list for this clip. Pick a category, make a new one, or leave it uncategorized.",
    ),
  clipDelete: help(
    "Delete clip",
    "Asks you to confirm, then deletes this clip from Cue. This cannot be undone. The original film or episode is not changed.",
  ),

  // Discover and search
  discoverHistory: help(
    "Watch history",
    "Opens your watch history. Titles are grouped by day or by series, with buttons to resume, mark watched or remove each entry, and filters for type, status, genre and sort order.",
  ),
  filterCatalog: help(
    "Filters and sorting",
    "Opens filters for the Discover or Library lists. Turn on offline only, choose a sort order, and filter by download state or genre. Press Apply to use the choices; Reset clears them. The number on the corner shows how many filters are on.",
  ),
  filterSearch: help(
    "Filter search results",
    "Opens a filter for search results. Choose All, Movies or Shows; press Apply to update the results. The number on the corner shows 1 when a type filter is on.",
  ),
  searchClear: help(
    "Clear search",
    "Clears the text in the search box. The keyboard stays open so you can type a new search right away.",
  ),
  recentRemove: help(
    "Remove recent search",
    "Removes this word from your recent searches. The other recent searches stay.",
  ),

  // Settings and downloads
  downloadSettings: help(
    "Download settings",
    "Opens download settings. Choose whether downloads run all at once or one at a time, and manage the release reminders you asked for.",
  ),
  filterDownloads: help(
    "Filters and sorting",
    "Opens filters for your downloads. Turn on offline only, choose a sort order, and filter by download state or genre. Press Apply to use the choices; Reset clears them. The number on the corner shows how many filters are on.",
  ),
  removeReminder: help(
    "Remove reminder",
    "Removes the release reminder for this title. Cue stops notifying you when it comes out; you can add the reminder again from the title page.",
  ),

  // Movie card quick actions
  movieBookmark: (isBookmarked: boolean) =>
    help(
      isBookmarked ? "Remove from library" : "Save to library",
      isBookmarked
        ? "Removes this title from your Library. Any download and watch history stay as they are."
        : "Saves this title to your Library so you can find it later. A message confirms the save.",
    ),
  movieDownload: (isOffline: boolean) =>
    help(
      isOffline ? "Saved" : "Download",
      isOffline
        ? "This title is saved on this device. Tap to play the downloaded copy with no connection."
        : "Opens the source list so you can pick a torrent to download. While the download runs, this button changes to a progress spinner.",
    ),
  movieWatch: ({
    isResolving,
    isOffline,
    isResume,
  }: {
    isResolving: boolean;
    isOffline: boolean;
    isResume: boolean;
  }) =>
    isResolving
      ? help(
          "Loading",
          "Cue is finding a source for the next episode. This button spins until the player opens.",
        )
      : isOffline
        ? help(
            "Play",
            "Plays the downloaded copy from this device. No connection is needed.",
          )
        : isResume
          ? help(
              "Resume",
              "Continues from where you stopped. For a series it opens the next episode with your saved progress; for a film the player jumps to your saved place. A spinner shows while Cue finds a source.",
            )
          : help(
              "Watch",
              "Opens the source list so you can choose a stream for this title. Long press an icon button to show its help.",
            ),

  // History list
  historyResume: help(
    "Resume",
    "Opens this title in the player at the moment you stopped. For a series it resumes the last episode you played. A spinner shows while Cue finds a source. The button is hidden once the title is marked watched.",
  ),
  historyWatched: help(
    "Mark watched",
    "Marks this title or season as watched and hides its progress. For a series season, every episode in it becomes watched. The entry stays in your history with the Watched label.",
  ),
  historyDelete: help(
    "Remove from history",
    "Asks you to confirm, then removes this title or season from your watch history. Your library saves and downloaded files stay on your device.",
  ),

  // Playlists
  playlistDelete: help(
    "Delete playlist",
    "Asks you to confirm, then deletes this playlist and its list of episodes. The episodes and their downloaded files stay on your device.",
  ),
  playlistRemoveEpisode: help(
    "Remove from playlist",
    "Removes this episode from the playlist. The downloaded file stays on your device, and you can add the episode again later.",
  ),

  // Media detail and sources
  detailShare: help(
    "Share title",
    "Opens the system share sheet with a link to this title's page on the Cue website, plus its title and year.",
  ),
  detailBookmark: (isBookmarked: boolean) =>
    help(
      isBookmarked ? "Remove from library" : "Save to library",
      isBookmarked
        ? "Removes this title from your Library. Your watch history and downloads stay as they are. A message confirms the change."
        : "Saves this title to your Library so you can find it later. A message confirms the save.",
    ),
  sourcesClearTarget: help(
    "Clear season or episode",
    "Removes the season or episode you chose for this source list. Cue then shows sources for the whole title again.",
  ),
  filterSources: help(
    "Filter sources",
    "Opens filters for the source list. For shows, choose All, Seasons or Episodes. Turn on Show all torrents to include duplicate releases that Cue normally hides. Press Apply to use the choices; the corner number shows how many are on.",
  ),
  torrentSeason: help(
    "View season episodes",
    "Opens the episode list for this season pack. Pick an episode to stream or download from the pack.",
  ),
  filterEpisodes: help(
    "Filter episodes",
    "Opens sort and filter options for the episode list. Sort by episode, rating or air date, and show all, watched or unwatched episodes. Press Apply to update the list; the corner number shows active filters.",
  ),
  episodeWatched: (watched: boolean) =>
    help(
      watched ? "Mark unwatched" : "Mark watched",
      watched
        ? "Marks this episode as not watched. Its checked button turns back to normal and your season progress drops by one episode."
        : "Marks this episode as watched. The button gets a primary check and your season progress goes up by one episode.",
    ),
  episodeMore: help(
    "Episode actions",
    "Opens the actions for this episode: share a link to it, choose another source, download it, or mark it watched or unwatched. Options that need an aired episode are hidden before the air date. The button shows a spinner while Cue finds a source for a download.",
  ),
  episodePlay: (notAired: boolean) =>
    help(
      notAired ? "Not aired yet" : "Play episode",
      notAired
        ? "This episode has not aired yet, so there is no source to play. The button shows a calendar and does nothing when tapped."
        : "Finds a source for this episode and opens it in the player. A spinner shows while Cue searches.",
    ),

  // Downloads list
  downloadSaveGallery: help(
    "Save to gallery",
    "Copies the finished download to the Cue album in your device gallery so other apps can open it. The button spins while the copy runs, and a message reports the result.",
  ),
  downloadRemove: help(
    "Remove download",
    "Asks you to confirm, then deletes this download from your device and frees its storage. It is removed from your downloads list.",
  ),
  downloadPauseResume: (isPaused: boolean) =>
    help(
      isPaused ? "Resume download" : "Pause download",
      isPaused
        ? "Continues this download from where it stopped. If the download mode is One at a time and another download is using the connection, this one waits its turn."
        : "Pauses this download. The partial file stays on your device and you can resume it from this button later.",
    ),

  // Clips categories and filters
  categoryEdit: (editing: boolean) =>
    help(
      editing ? "Done editing categories" : "Edit categories",
      editing
        ? "Leaves edit mode. Renamed categories are saved and the delete buttons disappear."
        : "Switches the category list into edit mode. Each category turns into a text box for renaming and a delete button appears beside it. Press this button again to finish.",
    ),
  categoryDelete: help(
    "Delete category",
    "Asks you to confirm, then deletes this category. Clips in it stay in your clips and become uncategorized.",
  ),
  filterClips: help(
    "Filter clips",
    "Opens filters for your clips. Choose type (videos or photos), source (yours or from a shared link), liked only, and a category. Press Apply to use them; the corner number shows how many are on.",
  ),
  filterHistory: help(
    "Filter watch history",
    "Opens filters for your watch history. Choose type, watched status, sort order and genres. Press Apply to use the choices; Reset clears them. The corner number shows how many filters are on.",
  ),

  // Reels
  reelClose: help(
    "Close the reel",
    "Stops every stream this reel opened and goes back to the screen before it. The same cleanup runs when you use the back gesture.",
  ),
  reelShare: help(
    "Share this clip",
    "Opens the system share sheet with this clip's title, note and Cue web link. Shown only when the clip has a share link.",
  ),
  reelLike: (liked: boolean) =>
    help(
      liked ? "Remove from liked" : "Like this moment",
      liked
        ? "Removes this moment from your liked clips and turns the heart white. A double tap does nothing to a moment that is already liked."
        : "Adds this moment to your liked clips and fills the heart. Double-tapping the video also likes it.",
    ),
  reelSave: (saved: boolean) =>
    help(
      saved ? "Clip saved" : "Save the clip",
      saved
        ? "This moment is already saved from the reel. The button is disabled and shows a tick."
        : "Saves this moment to your device gallery and keeps it in Clips. The button spins while Cue cuts the clip, then shows a tick.",
    ),
  reelOpenPlayer: help(
    "Open in the player",
    "Opens this moment in the full player, where you can use playback speed, subtitles and the other player controls. Hidden for photos.",
  ),

  // Subtitles and photo editor
  subtitleEarlier: help(
    "Show subtitles earlier",
    "Moves the subtitle timing 0.25 seconds earlier per tap. A negative delay makes text appear sooner, which helps when subtitles come after the speech. Disabled while subtitles are off.",
  ),
  subtitleLater: help(
    "Show subtitles later",
    "Moves the subtitle timing 0.25 seconds later per tap. A positive delay makes text appear later, which helps when subtitles come before the speech. Disabled while subtitles are off.",
  ),
  subtitleMoveDown: help(
    "Move subtitles down",
    "Moves the subtitle text 5% closer to the bottom of the player screen. The lowest it can go is 2% from the bottom. Disabled while subtitles are off or already at the bottom.",
  ),
  subtitleMoveUp: help(
    "Move subtitles up",
    "Moves the subtitle text 5% higher from the bottom of the player screen. The highest it can go is 80% from the bottom. Disabled while subtitles are off or already at the top.",
  ),
  prefsFontDown: help(
    "Smaller subtitle",
    "Makes subtitles one pixel smaller for the preview and all future videos. The smallest size is 12 px.",
  ),
  prefsFontUp: help(
    "Bigger subtitle",
    "Makes subtitles one pixel bigger for the preview and all future videos. The largest size is 48 px.",
  ),
  prefsMoveDown: help(
    "Move subtitles down",
    "Moves the subtitle position 5% closer to the bottom for the preview and all future videos. The lowest is 2% from the bottom.",
  ),
  prefsMoveUp: help(
    "Move subtitles up",
    "Moves the subtitle position 5% higher from the bottom for the preview and all future videos. The highest is 80% from the bottom.",
  ),
  photoSmaller: help(
    "Smaller subtitle",
    "Makes the subtitle text on this photo two pixels smaller, down to 12 px. The preview in this sheet changes to match.",
  ),
  photoBigger: help(
    "Bigger subtitle",
    "Makes the subtitle text on this photo two pixels bigger, up to 48 px. The preview in this sheet changes to match.",
  ),
  photoMoveDown: help(
    "Move subtitles down",
    "Moves the subtitle text on this photo 5% closer to the bottom edge. The lowest it can go is 2% from the bottom.",
  ),
  photoMoveUp: help(
    "Move subtitles up",
    "Moves the subtitle text on this photo 5% higher from the bottom edge. The highest it can go is 80% from the bottom.",
  ),

  // Offline notice
  offlineDismiss: help(
    "Dismiss the offline notice",
    "Hides the offline notice while you stay offline. It comes back the next time your connection drops.",
  ),
} as const;
