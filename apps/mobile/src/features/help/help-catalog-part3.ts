import type { HelpContent } from "@/features/help/types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

export const helpCatalogPart3 = {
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
  movieLike: (isLiked: boolean) =>
    help(
      isLiked ? "Remove from liked shows" : "Like this title",
      isLiked
        ? "Removes this title from Liked Shows. Tap again to like it once more."
        : "Adds this title to Liked Shows. A Liked Shows shelf on Home gives quick access to it. A message confirms the change, with Undo.",
    ),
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
        : "Starts a download. Cue picks the best healthy source for your internet speed by default. With Choose manually in Settings, Source picking, it opens the source list instead. While the download runs, this button shows a progress spinner.",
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
              "Starts playback from the best healthy source for your internet speed. With Choose manually in Settings, Source picking, it opens the source list so you choose a stream. Long press an icon button to show its help.",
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
} as const;
