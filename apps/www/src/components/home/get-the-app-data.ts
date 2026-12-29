import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { APK_FILES, DOWNLOAD_URL } from "@/lib/constants";

// The main question this page answers. Kept honest: the build ships as an APK
// from GitHub Releases, not from a store, because there is no store listing yet.
export const PLATFORMS = [
  {
    name: "Android",
    status: "Available now",
    detail:
      "Direct APK. Android 7.0 or newer (the APK minimum). Picture-in-picture needs Android 8.0.",
    href: DOWNLOAD_URL,
    action: "Download the APK",
    available: true,
  },
  {
    name: "Google Play",
    status: "Not yet",
    detail:
      "A store listing needs a review and an account. Until then the APK is the way.",
    href: null,
    action: null,
    available: false,
  },
  {
    name: "iPhone",
    status: "Not yet",
    detail:
      "The player is built for Android first. iOS needs its own build and its own player work.",
    href: null,
    action: null,
    available: false,
  },
];

// Sizes come from the update file the release script writes, so the page never
// shows a number that is out of date. Without the file the size column is left
// out and the page still builds.
const manifestPath = join(process.cwd(), "public/updates/android.json");
const manifest = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : null;

export const sizeFor = (key: string): string | null => {
  const size = manifest?.apks?.[key]?.size;
  return typeof size === "number" && size > 0
    ? `${(size / 1024 / 1024).toFixed(1)} MB`
    : null;
};

// The file itself lives where the update file points: the GitHub release. A
// copy on this site would break the link every time a new release goes out.
export const hrefFor = (key: string): string =>
  manifest?.apks?.[key]?.url ?? DOWNLOAD_URL;

export const FILES = [
  {
    ...APK_FILES.arm64,
    who: "Almost every phone made in the last eight years. Take this one first.",
    key: "arm64-v8a" as const,
  },
  {
    ...APK_FILES.arm32,
    who: "Older and low-cost 32-bit phones. If the 64-bit file will not install, try this.",
    key: "armeabi-v7a" as const,
  },
  {
    ...APK_FILES.x86_64,
    who: "Phone emulators and tablets with an Intel chip.",
    key: "x86_64" as const,
  },
  {
    ...APK_FILES.universal,
    who: "Runs on all of the above. Not sure which phone you have? Take this one.",
    key: "universal" as const,
  },
];

export const STEPS = [
  {
    title: "Download one file",
    body: "Pick the file for your phone above. The 64-bit ARM file fits almost every phone; the universal file runs on all of them.",
  },
  {
    title: "Allow the install",
    body: "Android asks once whether this source may install apps. Allow it for the browser you used, then open the file and install.",
  },
  {
    title: "Add a free TMDB key",
    body: "Make a free key at themoviedb.org and paste it into Cue. Posters and cast come from TMDB, episode lists from TMDB and TVmaze, and the key stays on the phone.",
  },
  {
    title: "Search and play",
    body: "Search for a title and Cue lists what it finds. Pick a result and the player opens and streams while the file arrives.",
  },
];
