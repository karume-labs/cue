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
  reelWatchFull: help(
    "Watch the full title",
    "Shown when a clip ends. Opens the whole movie or episode in the player, or its title page when the clip has no source, so you can watch all of it instead of only this moment.",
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

  // Offline notice
  offlineDismiss: help(
    "Dismiss the offline notice",
    "Closes the connection notice at the bottom of the screen. The notice comes back the next time your connection drops.",
  ),
} as const;
