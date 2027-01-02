import type { HelpContent } from "@/features/help/types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

export const helpCatalogPart5 = {
  // Reels
  reelClose: help(
    "Close the reel",
    "Stops every stream this reel opened and goes back to the screen before it. The same cleanup runs when you use the back gesture.",
  ),
  reelShare: help(
    "Share this moment",
    "Opens the system share sheet with this moment's title, note and Cue web link. Shown only when the moment has a share link.",
  ),
  reelLike: (liked: boolean) =>
    help(
      liked ? "Remove from liked" : "Like this moment",
      liked
        ? "Removes this moment from your liked moments and turns the heart white. A double tap does nothing to a moment that is already liked."
        : "Adds this moment to your liked moments and fills the heart. The Moments filter can then show only liked moments.",
    ),
  reelBookmark: (bookmarked: boolean) =>
    help(
      bookmarked ? "Change collection" : "Bookmark in a collection",
      bookmarked
        ? "Opens the collections sheet with the current collection selected. Pick another collection, or choose No category to remove the bookmark."
        : "Opens the collections sheet. Pick a preset or custom category to bookmark this moment in it. A new category can be made in the sheet too.",
    ),
  reelSave: (saved: boolean) =>
    help(
      saved ? "Moment saved" : "Save the moment",
      saved
        ? "This moment is already saved from the reel. The button is disabled and shows the download icon."
        : "Saves this moment to your device gallery and keeps it in Moments. The button spins while Cue cuts the moment, then shows the download icon again.",
    ),
  reelPlayPause: (paused: boolean) =>
    help(
      paused ? "Play this moment" : "Pause this moment",
      paused
        ? "Plays this moment again from where it stopped. At the end of the moment, it plays the moment from the start."
        : "Pauses this moment on the current frame. Tap the video to continue.",
    ),
  reelOpenPlayer: help(
    "Open in the player",
    "Opens this moment in the full player, where you can use playback speed, subtitles and the other player controls. Hidden for photos.",
  ),
  reelWatchFull: help(
    "Watch the full title",
    "Shown when a moment ends. Opens the whole movie or episode in the player, or its title page when the moment has no source, so you can watch all of it instead of only this moment.",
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
  photoClose: help(
    "Close the photo editor",
    "Closes the photo editor without saving the photo. The photo is saved only when you press Save photo.",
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

  // Full screen photo viewer
  photoViewerExit: help(
    "Exit full screen",
    "Leaves the full screen photo view and returns to the screen before it, for example the reel or the title page. Tap the photo to hide or show the controls.",
  ),
  photoViewerDownload: help(
    "Download photo",
    "Saves the photo you are viewing to your phone gallery. A remote poster downloads first; a local photo is copied to the gallery.",
  ),
  reelPeep: help(
    "View photo full screen",
    "Opens the photo in the full screen viewer. Swipe between carousel photos, pinch or double tap to zoom, and tap once to hide or show the controls.",
  ),
  carouselAdd: help(
    "Add to carousel",
    "Saves this shot into the carousel you are building. Close the sheet, seek to the next frame, and take another screenshot. Finish the carousel from the bar at the top.",
  ),
  carouselFinish: help(
    "Finish carousel",
    "Saves all the shots in this carousel as one photo entry. Open it in the reel to swipe through the photos or view them full screen.",
  ),
  carouselDiscard: help(
    "Discard carousel",
    "Removes every shot in the carousel you are building. Photos already saved to your gallery stay there.",
  ),

  // Offline notice
  offlineDismiss: help(
    "Dismiss the offline notice",
    "Closes the connection notice at the bottom of the screen. The notice comes back the next time your connection drops.",
  ),
} as const;
