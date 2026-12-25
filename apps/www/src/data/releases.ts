import { REPO_URL } from "@/lib/constants";

export interface Release {
  version: string;
  date: string;
  title: string;
  summary: string;
  highlights: string[];
  /** Link to the release page with the APK files and full notes. */
  githubUrl: string;
}

const tagUrl = (version: string) => `${REPO_URL}/releases/tag/v${version}`;

/**
 * Android releases, newest first. Each entry says what changed for the person
 * using the app. The GitHub link holds the APK files and the full notes.
 */
export const RELEASES: Release[] = [
  {
    version: "1.0.10",
    date: "2026-12-25",
    title: "Share clips by link, save from Clips and a clearer watermark",
    summary:
      "Share a clip with a link that opens the reel on that clip, save clips and photos to your device from the Clips list, and see the Cue site in the middle of clips and photos.",
    highlights: [
      "Saved clips carry the Cue logo on the left, the Karume Labs logo on the right and https://cue.karume.one in the middle. The Karume Labs logo now sits straight on the picture with no tile behind it.",
      "Share a clip with a link. The link carries the clip data, opens the reel on that clip, and shows an Add to my clips button.",
      "Filter Clips by source: All, Mine or From shared, and see which clips came from a shared link.",
      "Save clips and photos to your device from the Clips list, even when they are already stored in the app.",
      "Onboarding asks for photo library access to save clips and photos, and Advanced search now comes after the Notifications step.",
      "The You're offline bar no longer pushes tab headers down or leaves an empty gap under it.",
      "The next episode shows up 5 seconds before the end and starts by itself, with the controls out of the way.",
      "Pinch the video to switch between fit and fill. Save a clip from the player, the Clips list or the Clips reel.",
      "More Like This has a See more card that opens the full list of similar titles.",
      "Onboarding has one button per step, sources open in a bottom sheet, and the bottom tabs are easier to hit.",
      "The splash screen and app icon are always black, with the Karume Labs logo on the start screen.",
      "Continue Watching keeps a show after its episode ends, and clip marks line up with the seek bar.",
      "Save a photo from the player with the Cue and Karume Labs logos. Pick the subtitle lines around the frame and change the subtitle size, colour, background and position.",
      "Filter Clips by Videos or Photos, and photos play in the reel as full-screen pages.",
      "Subtitles show on the first play for more titles, and a long player title is cut with an ellipsis.",
    ],
    githubUrl: tagUrl("1.0.10"),
  },
  {
    version: "1.0.9",
    date: "2026-12-22",
    title: "Player gestures that follow the screen, and names on every button",
    summary:
      "The player now works the same in landscape and portrait, and every icon shows its name on a long press.",
    highlights: [
      "Double-tap zones follow the live screen size after the player turns sideways.",
      "Long-press any icon-only player control to see its name, including the recording pill, cast mute and Up Next close.",
      "New player guide with labelled screenshots on the site.",
    ],
    githubUrl: tagUrl("1.0.9"),
  },
  {
    version: "1.0.8",
    date: "2026-12-22",
    title: "Reliable episode autoplay and a cleaner start",
    summary:
      "Autoplay picks better sources, the app blocks builds that are too old, and screens stay upright outside the player.",
    highlights: [
      "Episode autoplay checks real data and skips packs that deliver zero bytes or that you already have.",
      "Old builds open a full-screen update block until the new APK is installed.",
      "Guided onboarding slides for permissions and the TMDB key.",
      "New filter sheets and loading skeletons for search, episodes and season lists.",
      "Only the player turns sideways. Other screens stay upright even with auto-rotate on.",
      "YTS search fixes and cleaner episode file names.",
    ],
    githubUrl: tagUrl("1.0.8"),
  },
  {
    version: "1.0.7",
    date: "2026-12-21",
    title: "Watch History that groups your shows your way",
    summary:
      "Watch History can group by show or franchise and shows whole shows, seasons or single episodes.",
    highlights: [
      "Group Watch History by show or franchise, and switch between whole shows, seasons and episodes.",
      "Each title remembers its own Watch History view.",
      "New Karume Labs start screen and a cleaner About page.",
      "The player returns to portrait after you leave it.",
      "Slow actions like episode downloads show feedback at once, and Pause all and Resume all wait for their work.",
    ],
    githubUrl: tagUrl("1.0.7"),
  },
  {
    version: "1.0.6",
    date: "2026-12-15",
    title: "A quieter gallery and casting that works",
    summary:
      "Cue keeps its files out of the phone gallery, and casting loads MKV files and plays the right episode.",
    highlights: [
      "The Cue folder stays out of the phone gallery, so downloads and temporary files do not appear as photos.",
      "The TV is told the real file type, so MKV and other files load.",
      "Cast from a season pack plays the episode you picked.",
      "Controls and sheets stay above the phone bars.",
      "New Subtitle Position setting.",
    ],
    githubUrl: tagUrl("1.0.6"),
  },
  {
    version: "1.0.5",
    date: "2026-12-14",
    title: "Cast fixes and a build ready for newer Android",
    summary:
      "Casting works again, controls stay clear of the system bars, and the build is 16 KB page safe.",
    highlights: [
      "Cast works again and a failed cast lets you tap the button to retry.",
      "Controls and sheets sit above the phone bars in portrait and landscape.",
      "Subtitle Position can be set in the player and in Settings.",
      "The app is 16 KB page safe, so Android no longer shows the compatibility warning.",
    ],
    githubUrl: tagUrl("1.0.5"),
  },
  {
    version: "1.0.4",
    date: "2026-12-13",
    title: "Updates that keep downloading",
    summary:
      "The update prompt is a bottom sheet, and a download keeps going while the app is in the background.",
    highlights: [
      "Unreleased films and episodes no longer play.",
      "The update prompt opens as a bottom sheet, and a download keeps going in the background.",
      "Fixed a bug where the update sheet never drew.",
    ],
    githubUrl: tagUrl("1.0.4"),
  },
  {
    version: "1.0.3",
    date: "2026-12-12",
    title: "A calmer Cue menu",
    summary:
      "The Cue long-press menu opens in a bottom sheet and offers Undo after you hide a pick.",
    highlights: [
      "The Cue long-press menu opens in a bottom sheet, not a system alert.",
      "Not interested hides the Cue, and the same sheet offers Undo.",
    ],
    githubUrl: tagUrl("1.0.3"),
  },
  {
    version: "1.0.2",
    date: "2026-12-12",
    title: "Cast to a TV and better search",
    summary:
      "Cue can send a video to a TV, search finds the right title more often, and the episode list is fixed.",
    highlights: [
      "Cast a video from the player to a TV.",
      "Search finds the right title more often.",
      "The app fits small and large screens.",
      "The season screen is no longer blank, and the episode list shows every episode.",
      "Loading placeholders have the right size and colour on every screen.",
    ],
    githubUrl: tagUrl("1.0.2"),
  },
  {
    version: "1.0.1",
    date: "2026-12-11",
    title: "The first public build",
    summary:
      "The first Android build of Cue, with downloads and the in-app updater.",
    highlights: [
      "First public APK for Android 7.0 and newer.",
      "The in-app updater finds and downloads new releases.",
      "Four APK files cover almost every phone, with a universal file as a fallback.",
    ],
    githubUrl: tagUrl("1.0.1"),
  },
];
