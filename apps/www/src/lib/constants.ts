/**
 * Site-wide constants for the Cue site.
 *
 * `SITE_URL` is the single in-code source for the deployed origin, and it must
 * stay in sync with the `site` field in `astro.config.mjs` (Astro reads that
 * field into `Astro.site`, which feeds the canonical and OG tags).
 */
export const SITE_URL = "https://cue.karume.one";

export const SITE_NAME = "Cue";

/** The Android application ID, used by the web manifest and app links. */
export const ANDROID_PACKAGE_NAME = "com.karume_labs.cue";

export const TAGLINE = "Your shows. Your library. Your phone.";

/**
 * Where the Android build is published. GitHub Releases on the repo is the one
 * place that always exists for this project; the first release there is the
 * first public build. Change this line only, and both the hero button and the
 * Get the app section follow.
 */
export const DOWNLOAD_URL =
  "https://github.com/karume-labs/cue/releases/latest";

/** The newest Android build. Keep in step with apps/mobile/app.json. */
export const APP_VERSION = "1.0.15";

/**
 * Where `scripts/publish-update.mjs` puts the APKs and the update file the app
 * reads at startup. Files are named by CPU type, plus one universal fallback.
 */
export const UPDATES_BASE_URL = "https://cue.karume.one/updates";

export const APK_FILES = {
  arm64: { file: "app-arm64-v8a-release.apk", label: "64-bit ARM" },
  arm32: { file: "app-armeabi-v7a-release.apk", label: "32-bit ARM" },
  x86_64: { file: "app-x86_64-release.apk", label: "x86_64" },
  universal: { file: "app-universal-release.apk", label: "Universal" },
} as const;

export const REPO_URL = "https://github.com/karume-labs/cue";

/**
 * Primary navigation. Blogs and the legal pages are top-level so they are
 * reachable from every route and discoverable by crawlers.
 */
export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/releases", label: "Releases" },
  { href: "/blogs", label: "Blogs" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/copyright", label: "Copyright" },
] as const;
