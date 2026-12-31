import type { HelpContent } from "@/features/help/types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

export const helpCatalogPart2 = {
  // Player: recording pill
  recordingOpen: help(
    "Open the recording",
    "Opens the Moment sheet for the recording that is running. There you can write a note, mark the end, save the moment or export the moment. The recording stays live until you stop it or discard it.",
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
    "Sets the end of the moment at the current moment and opens the Moment sheet. From there you can keep the note, save a photo or export a short moment.",
  ),
  recordingDiscard: help(
    "Discard recording",
    "Throws away the moment range that is being recorded. Cue asks you to confirm first.",
  ),
  recordingExpand: (expanded: boolean) =>
    help(
      expanded ? "Hide recording controls" : "Show recording controls",
      expanded
        ? "Hides the pause, stop and discard buttons. The recording keeps running while they are hidden; tap the arrow again to show them."
        : "Shows the pause, stop and discard buttons for the recording. Tap the arrow again to hide them while the recording keeps running.",
    ),
  momentCancel: help(
    "Cancel the moment",
    "Stops any preview or recording, clears the moment range and closes the Moment sheet. Nothing is added to Moments.",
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
  // Moments list
  momentPlay: (isPhoto: boolean) =>
    help(
      isPhoto ? "Open photo" : "Play moment",
      isPhoto
        ? "Opens this photo in the viewer at once. Same as tapping the moment card or pressing Open photo in the actions sheet."
        : "Plays this moment in the reel at once. Same as tapping the moment card or pressing Play in the actions sheet.",
    ),
  momentSave: help(
    "Save to device",
    "Copies this moment or photo into your device gallery so other apps can open it. While the copy runs, a spinner replaces the button icon. Once the file is in your gallery, the save action hides.",
  ),
  momentMore: help(
    "More actions",
    "Opens the moment actions sheet with Play, Save to device, Edit, Share, Category and Delete.",
  ),
  momentEdit: help(
    "Edit moment",
    "Opens the moment editor with the same controls as the moment sheet in the player. Change the range or note, preview, save a new video for the range, keep the moment without a new file, or save a photo from the moment.",
  ),
  momentShare: help(
    "Share moment",
    "Opens the system share sheet for this moment. The message carries its title, note and a Cue web link that plays the moment in a browser.",
  ),
  momentCategory: (categoryName?: string) =>
    help(
      categoryName ? `Category: ${categoryName}` : "Add a category",
      categoryName
        ? `Opens the category list for this moment. The current category is ${categoryName}. Pick another category, clear it, or make a new one.`
        : "Opens the category list for this moment. Pick a category, make a new one, or leave it uncategorized.",
    ),
  momentDelete: help(
    "Delete moment",
    "Asks you to confirm, then deletes this moment from Cue. This cannot be undone. The original film or episode is not changed.",
  ),

  // Discover and search
  continueRemove: help(
    "Remove from Continue Watching",
    "Hides this title from Continue Watching. Your watch history stays as it is. Play the title again to bring it back.",
  ),
  discoverSearch: help(
    "Search",
    "Opens the search page. Search movies, shows and anime, and see your recent searches.",
  ),
  discoverHistory: help(
    "Watch history",
    "Opens your watch history. Titles are grouped by day or by series, with buttons to resume, mark watched or remove each entry, and filters for type, status, genre and sort order.",
  ),
  filterCatalog: help(
    "Filters and sorting",
    "Opens filters for the Discover or Library lists. Turn on offline only, choose a sort order, and filter by download state or genre. Press Apply to use the choices; Reset clears them. The number on the corner shows how many filters are on.",
  ),
  searchFilters: help(
    "Search filters and sorting",
    "Opens filters for the search results. Choose what to search in, the type, genre, year range, minimum rating and language, or sort by relevance, rating, year or title. Press Apply to use the choices; Reset clears them. The number on the corner shows how many filters are on.",
  ),
  searchClear: help(
    "Clear search",
    "Clears the text in the search box. The keyboard stays open so you can type a new search right away.",
  ),

  // Local files
  playFileFromDevice: help(
    "Import and play a file from this device",
    "Opens the phone's file picker. Pick a video file on this device and Cue plays it in the player at once. Nothing is downloaded or copied.",
  ),
} as const;
