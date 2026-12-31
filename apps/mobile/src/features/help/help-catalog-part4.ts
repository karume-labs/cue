import type { HelpContent } from "@/features/help/types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

export const helpCatalogPart4 = {
  // Media detail and sources
  detailShare: help(
    "Share title",
    "Opens the system share sheet with a link to this title's page on the Cue website, plus its title and year.",
  ),
  detailFocus: (focused: boolean) =>
    help(
      focused ? "Exit poster focus" : "Focus on poster",
      focused
        ? "Shows the title details and buttons again."
        : "Shows only the poster in full screen and hides the title details, buttons and bars. Tap the button or the poster to go back.",
    ),
  detailBookmark: (isBookmarked: boolean) =>
    help(
      isBookmarked ? "Remove from library" : "Save to library",
      isBookmarked
        ? "Removes this title from your Library. Your watch history and downloads stay as they are. A message confirms the change."
        : "Saves this title to your Library so you can find it later. A message confirms the save.",
    ),
  detailLike: (isLiked: boolean) =>
    help(
      isLiked ? "Remove from liked shows" : "Like this title",
      isLiked
        ? "Removes this title from Liked Shows. The shelf on Home and its full list update at once. A message confirms the change."
        : "Adds this title to Liked Shows. A Liked Shows shelf on Home gives quick access to it, with a See more button for the full list.",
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
    "Opens the episode list for this season or series pack. Pick an episode to stream or download from the pack. On a single episode row the button stays visible but is disabled, and its tap says why.",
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
    "Opens the actions for this episode: download it, choose another source, share a link to it, or mark it watched or unwatched. Options that need an aired episode are hidden before the air date. The button shows a spinner while Cue finds a source for a download.",
  ),
  episodePlay: (notAired: boolean) =>
    help(
      notAired ? "Not aired yet" : "Play episode",
      notAired
        ? "This episode has not aired yet, so there is no source to play. The button shows a calendar and does nothing when tapped."
        : "Finds the best healthy source for this episode and opens it in the player. A spinner shows while Cue searches. With Choose manually in Settings, Source picking, Cue opens the source list instead.",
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

  // Moments categories and filters
  categoryEdit: (editing: boolean) =>
    help(
      editing ? "Done editing categories" : "Edit categories",
      editing
        ? "Leaves edit mode. Renamed categories are saved and the delete buttons disappear."
        : "Switches the category list into edit mode. Each category turns into a text box for renaming and a delete button appears beside it. Press this button again to finish.",
    ),
  categoryDelete: help(
    "Delete category",
    "Asks you to confirm, then deletes this category. Moments in it stay in your moments and become uncategorized.",
  ),
  filterMoments: help(
    "Filter moments",
    "Opens filters for your moments. Choose type (videos or photos), source (yours or from a shared link), liked only, and a category. Press Apply to use them; the corner number shows how many are on.",
  ),
  filterHistory: help(
    "Filter watch history",
    "Opens filters for your watch history. Choose type, watched status, sort order and genres. Press Apply to use the choices; Reset clears them. The corner number shows how many filters are on.",
  ),
} as const;
