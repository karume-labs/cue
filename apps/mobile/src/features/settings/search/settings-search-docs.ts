import {
  type SettingsSearchDoc,
  settingsSearchDoc,
} from "@/features/settings/search/settings-search-doc-types";
import { SETTINGS_SEARCH_DOCS_PART2 } from "@/features/settings/search/settings-search-docs-part2";

// Every searchable row on the Settings screen. Each entry carries the words a
// person may type for it, so keyword search works without the model, and the
// same text gives the model a clear description to embed.
export {
  type SettingsSearchDoc,
  settingsDocText,
} from "@/features/settings/search/settings-search-doc-types";

const doc = settingsSearchDoc;

const SETTINGS_SEARCH_DOCS_PART1: SettingsSearchDoc[] = [
  doc(
    "theme",
    "Appearance",
    "Theme",
    "Choose device, dark or light colors",
    "dark mode, light mode, device, system, automatic, auto, phone theme, appearance, colors, night, brightness, black, white",
  ),
  doc(
    "offline-mode",
    "Playback",
    "Offline Mode",
    "Only show downloaded movies",
    "offline, downloads only, no internet, airplane, save data, mobile data, wifi",
  ),
  doc(
    "subtitles",
    "Playback",
    "Subtitle Preferences",
    "Font size, color, and overlay",
    "subtitles, captions, font size, text size, bigger, smaller, color, outline, background, overlay, readable",
  ),
  doc(
    "advanced-search",
    "Search",
    "Advanced search",
    "Search by meaning, names and keywords",
    "semantic search, ai, model, meaning, smart search, embedding, download model, index, rebuild index, offline search",
  ),
  doc(
    "source-picking",
    "Playback",
    "Source picking",
    "Auto pick or choose the source yourself",
    "source, auto pick, manual, stream, server, torrent, best source, healthy source, play source",
  ),
  doc(
    "preferred-quality",
    "Playback",
    "Preferred quality",
    "Pick the preferred resolution for playing",
    "quality, resolution, 1080p, 720p, 480p, 2160p, 4k, hd, video quality, stream quality",
  ),
  doc(
    "video-fit",
    "Playback",
    "Video fit",
    "Fit keeps the frame; fill crops the edges",
    "fit, fill, crop, stretch, aspect ratio, zoom, screen size, player size",
  ),
  doc(
    "earlier-episodes",
    "Playback",
    "Earlier episodes",
    "Mark previous episodes when starting mid-show",
    "mark watched, previous episodes, earlier seasons, earlier episodes, mid season, start episode, resume",
  ),
  doc(
    "cues",
    "Recommendations",
    "Cues",
    "How often handpicked titles show in rows",
    "cues, recommendations, suggestions, handpicked, picks, heavy, light, standard, frequency",
  ),
  doc(
    "reset-hidden-cues",
    "Recommendations",
    "Reset hidden Cues",
    "Show hidden Cues again",
    "hidden cues, unhide, restore cues, reset cues, show again",
  ),
  doc(
    "save-watch-history",
    "History",
    "Save watch history",
    "Keep what you watch and where you stopped",
    "watch history, history tracking, progress, resume, continue watching, privacy, save progress",
  ),
];

export const SETTINGS_SEARCH_DOCS: SettingsSearchDoc[] = [
  ...SETTINGS_SEARCH_DOCS_PART1,
  ...SETTINGS_SEARCH_DOCS_PART2,
];
