import { releasesPart2 } from "@/data/releases-part2";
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
    version: "1.0.15",
    date: "2026-12-31",
    title: "Black scroll areas fixed",
    summary:
      "Screens that use pull-to-refresh showed black scroll areas. They show their content again.",
    highlights: [
      "Fixed the scroll view bug that made screens with pull-to-refresh show black instead of their content.",
    ],
    githubUrl: tagUrl("1.0.15"),
  },
  {
    version: "1.0.14",
    date: "2026-12-29",
    title: "A cleaner back button and safe pull-to-refresh",
    summary:
      "Back closes modal layers before leaving a screen, and pull-to-refresh spinners stay clear of the camera cutout on every screen.",
    highlights: [
      "Back closes modal layers before leaving a screen.",
      "Pull-to-refresh spinners stay clear of the camera cutout on every screen.",
    ],
    githubUrl: tagUrl("1.0.14"),
  },
  {
    version: "1.0.13",
    date: "2026-12-27",
    title: "Built-in search sources, clearer buttons and cleaner settings",
    summary:
      "Cue finds titles with built-in search sources, uses one clear button rule on every screen and sheet, and groups its settings into a cleaner layout.",
    highlights: [
      "Cue now searches its built-in sources. Type a title and play a result right away; adding a video file or your own media server is optional.",
      "Buttons follow one rule on every screen and sheet: the main action is on the right and bigger, secondary actions sit on the left, and destructive actions use a dimmed primary tone instead of red.",
      "Settings source rows put Play or Browse on the right as the main action, with small Check, Edit and Remove buttons on the left.",
      "Episode actions start with Play and Download episode. The Moment sheet keeps Keep moment and Save photo above the keyboard when you write a note.",
      "Deleting a moment removes its file and frame from Cue storage, unless another moment uses the same file. On startup, Cue clears old moment and photo files with no moment left.",
      "Settings has a cleaner layout for subtitle preferences, player fit, Cue detail level, theme, backup, storage and TMDB key.",
      "The site and legal pages describe the built-in search sources, and the new open-source post explains how Cue works.",
    ],
    githubUrl: tagUrl("1.0.13"),
  },
  {
    version: "1.0.12",
    date: "2026-12-26",
    title: "Sound in moments, moment editing and short share links",
    summary:
      "Moments keep sound with AAC encoding and FFmpeg fallback, saved moments can be edited from the Moments tab, shared links use short paths with TMDB preview cards, and earlier episodes are marked watched when you start mid-show.",
    highlights: [
      "Moments keep sound for AC3, EAC3, DTS, TrueHD and FLAC audio by converting it to AAC, with an FFmpeg fallback when the phone decoder fails.",
      "Edit a saved moment from the Moments tab: change its start and end time or its note without cutting the file again.",
      "Share movies, shows, episodes and moments with short links. Shared pages on the site show a preview card with TMDB details and an Open in Cue button, and moment links open the moment in Cue.",
      "Starting an episode mid-show marks the earlier episodes as watched in Watch History.",
      "The player seek bar shows a compact jump badge for double-tap and hold gestures, with a countdown outline while it stays on screen.",
      "Toasts and help tips show a countdown outline and a close button, and the help sheet has an Understood button at the bottom.",
      "Buttons that do work show a spinner in place of their label and report a busy state to screen readers.",
      "Tap a downloading or paused download card to pause or resume it, and tap a finished card to play it.",
      "The star reminder and its guide moved to Settings, About, Support Cue.",
      "Episode rows play with a tap anywhere on the row, and pull-to-refresh matches the Cue primary colour on Downloads and Browse.",
    ],
    githubUrl: tagUrl("1.0.12"),
  },
  {
    version: "1.0.11",
    date: "2026-12-25",
    title: "Help on every button, smarter downloads and instant details",
    summary:
      "Long press any icon button for its name and help, download one title at a time, get release reminders, and open titles, episodes and shared links faster.",
    highlights: [
      "Long press any icon button to see its name, then tap the label to read what it does. Screen readers get a What does this do? action on every wrapped button.",
      "Download settings: pick All at once or One at a time. Queued downloads wait their turn and start the next one by themselves.",
      "Download notifications show the poster with the Cue badge, live speed and time left, and open that download when tapped.",
      "Set a reminder for a title that is not out yet. It fires at 9:00 on release day with the poster, even after a restart.",
      "Titles open at once from the card already on screen, and episodes and season lists load from the TMDB disk cache with no spinner.",
      "Download cards share one clean layout. Finished downloads have Play, Download and Delete buttons, and Save works on newer Android versions.",
      "Moments still save when the Cue album cannot be used, and the Moments list tells you when a file stays in app storage.",
      "More Like This shows loading skeletons instead of spinners.",
      "Shared title links show a real preview card with the title, poster, rating and summary on the site, and cue:// links open the right screen directly.",
      "Continue Watching has its own full screen with every show in progress, and the Discover search bar clears when you open a title.",
      "A new Home card and guide show how to star Cue on GitHub. Tap I starred it to hide the card for good, or turn it off in Settings.",
      "A full-screen update block only opens at app start, so an update never takes you off a screen you are using.",
      "Update downloads show speed and time left on the About page, and the download screen has a counter button for active downloads.",
      "The floating active download counter on the Library tab opens the Downloads list, and a download notification tap flashes the matching row.",
      "Normal app code can no longer open Android permission pages by mistake; permission prompts stay in onboarding.",
    ],
    githubUrl: tagUrl("1.0.11"),
  },
  {
    version: "1.0.10",
    date: "2026-12-25",
    title: "Share moments by link, save from Moments and a clearer watermark",
    summary:
      "Share a moment with a link that opens the reel on that moment, save moments and photos to your device from the Moments list, and see the Cue site in the middle of moments and photos.",
    highlights: [
      "Saved moments carry the Cue logo on the left, the Karume Labs logo on the right and https://cue.karume.one in the middle. The Karume Labs logo now sits straight on the picture with no tile behind it.",
      "Share a moment with a link. The link carries the moment data, opens the reel on that moment, and shows an Add to my moments button.",
      "Filter Moments by source: All, Mine or From shared, and see which moments came from a shared link.",
      "Save moments and photos to your device from the Moments list, even when they are already stored in the app.",
      "Onboarding asks for photo library access to save moments and photos, and Advanced search now comes after the Notifications step.",
      "The You're offline bar no longer pushes tab headers down or leaves an empty gap under it.",
      "The next episode shows up 5 seconds before the end and starts by itself, with the controls out of the way.",
      "Pinch the video to switch between fit and fill. Save a moment from the player, the Moments list or the Moments reel.",
      "More Like This has a See more card that opens the full list of similar titles.",
      "Onboarding has one button per step, sources open in a bottom sheet, and the bottom tabs are easier to hit.",
      "The splash screen and app icon are always black, with the Karume Labs logo on the start screen.",
      "Continue Watching keeps a show after its episode ends, and moment marks line up with the seek bar.",
      "Save a photo from the player with the Cue and Karume Labs logos. Pick the subtitle lines around the frame and change the subtitle size, colour, background and position.",
      "Filter Moments by Videos or Photos, and photos play in the reel as full-screen pages.",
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
  ...releasesPart2,
];
