import type { HelpContent } from "@/features/help/types";

const help = (label: string, description: string): HelpContent => ({
  label,
  description,
});

export const helpCatalogPart1 = {
  // Shared headers
  back: help(
    "Back",
    "Leaves this screen and returns to the previous one. If you opened this screen from a link or a notification, Back returns to the screen before it. On Android you can also swipe in from the screen edge; the previous screen shows while you swipe.",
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
  playerMoment: help(
    "Mark this moment",
    "Opens the Moment editor with the current moment as the start. Let the video play or set the end, then keep the note, save a photo or export a short moment. The video keeps playing behind the sheet. Hidden when the video ends.",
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
  playerReels: help(
    "Reels view",
    "Switches between the player and the reels view. If you opened the player from a reel, it returns to that reel. Otherwise it opens the reel on a moment from this title when one exists, so you can keep watching in the reel.",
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
  playerPrevMoment: help(
    "Previous moment",
    "Jumps back to the start of the moment marker before the current time. It stays on screen and is disabled when there is no earlier moment. The markers sit above the seek bar.",
  ),
  playerNextMoment: help(
    "Next moment",
    "Jumps forward to the start of the next moment marker. It stays on screen and is disabled when there is no later moment. The markers sit above the seek bar.",
  ),
  playerPreciseSeek: help(
    "Precise seek",
    "Opens the filmstrip with frame thumbnails, a fixed centre playhead and your moments marked with pins. You can also open it while scrubbing the timeline by pulling up. Use the arrow buttons to step one second at a time, or Play to resume from the selected time.",
  ),
  playerTime: (showRemaining: boolean) =>
    help(
      showRemaining ? "Show total time" : "Show time left",
      showRemaining
        ? "Shows the total length of the video instead of the time left. Tap again to go back to the countdown. While you drag the seek bar, this clock follows your finger."
        : "Shows the time left in the video instead of the total length. Tap again to see the total. While you drag the seek bar, this clock follows your finger.",
    ),

  // Player: precise seek filmstrip
  preciseEarlier: help(
    "Back one second",
    "Moves the selected time one second earlier and scrolls the filmstrip to match. The left arrow button is the arrow-key alternative to the pull gesture.",
  ),
  preciseLater: help(
    "Forward one second",
    "Moves the selected time one second later and scrolls the filmstrip to match. The right arrow button is the arrow-key alternative to the pull gesture.",
  ),
  precisePlay: help(
    "Play",
    "Closes the filmstrip and resumes the video from the selected time. Tapping the video does the same.",
  ),
  preciseClose: help(
    "Close precise seek",
    "Closes the filmstrip and keeps the video paused at the selected time. Swiping down on the filmstrip also closes it.",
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

  // Player: volume and brightness sliders
  gestureVolumeToggle: (muted: boolean) =>
    help(
      muted ? "Unmute" : "Mute",
      muted
        ? "Turns the sound back on at the level from before the mute. The slider beside this button sets the volume and goes up to 200% for a boost. Values over 100% can harm your device."
        : "Mutes the sound and saves the current level. Tap again to put the level back. The slider beside this button sets the volume and goes up to 200% for a boost. Values over 100% can harm your device.",
    ),
  gestureBrightnessToggle: (dimmed: boolean) =>
    help(
      dimmed ? "Restore brightness" : "Dim screen",
      dimmed
        ? "Puts the screen brightness back to the level from before the dim. The slider beside this button sets the brightness and goes up to 200% for a boost. Values over 100% can harm your device."
        : "Dims the screen to 5% and saves the current brightness. Tap again to put the level back. The slider beside this button sets the brightness and goes up to 200% for a boost. Values over 100% can harm your device.",
    ),
} as const;
