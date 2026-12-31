import {
  type SettingsSearchDoc,
  settingsSearchDoc,
} from "@/features/settings/search/settings-search-doc-types";

const doc = settingsSearchDoc;

export const SETTINGS_SEARCH_DOCS_PART2: SettingsSearchDoc[] = [
  doc(
    "watch-history",
    "History",
    "Watch history",
    "Browse, search and manage saved history",
    "history list, watched, continue watching, manage history, recently watched, delete history",
  ),
  doc(
    "replay-onboarding",
    "General",
    "Replay Onboarding",
    "Start the introduction again",
    "onboarding, intro, tutorial, welcome, setup, walkthrough, start again",
  ),
  doc(
    "show-tips",
    "General",
    "Show tips",
    "One short note on each screen, shown once",
    "tips, hints, notes, first time, help notes, coach marks",
  ),
  doc(
    "show-helpers",
    "General",
    "Show helpers",
    "Long press an icon to see its label and help",
    "helpers, long press, labels, tooltips, icon help, accessibility",
  ),
  doc(
    "about",
    "General",
    "About",
    "App info and developer",
    "version, developer, app info, build, credits, attributions, licenses, links, update",
  ),
  doc(
    "backup-restore",
    "Backup",
    "Backup & Restore",
    "Back up and restore your data",
    "backup, restore, export, import, library backup, daily backup, reinstall, transfer data",
  ),
  doc(
    "tmdb-key",
    "Integrations",
    "TMDB API Key",
    "Key saved on this device",
    "tmdb, api key, metadata, the movie database, key, posters, movie info",
  ),
  doc(
    "storage",
    "Storage",
    "Storage",
    "Clear cached data and manage storage",
    "space, disk space, cache, clear cache, gb, used, free space, manage storage, device storage, clean",
  ),
  doc(
    "cue-folder",
    "Storage",
    "Cue Folder",
    "Choose where Cue keeps its files",
    "download folder, folder location, storage location, shared storage, choose folder, path, files, sdcard",
  ),
  doc(
    "own-files-servers",
    "Sources",
    "Own files and servers",
    "Add a video file or your own server",
    "media server, local files, own files, network, url, webdav, smb, ftp, http, stream own files, vpn, extra sources",
  ),
];
