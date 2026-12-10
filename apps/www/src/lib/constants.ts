/**
 * Site-wide constants for the Cue site.
 *
 * `SITE_URL` is the single in-code source for the deployed origin, and it must
 * stay in sync with the `site` field in `astro.config.mjs` (Astro reads that
 * field into `Astro.site`, which feeds the canonical and OG tags).
 */
export const SITE_URL = "https://cue.karume.one";

export const SITE_NAME = "Cue";

export const TAGLINE = "Your shows. Your sources. Your phone.";

/**
 * Where the Android build is published. GitHub Releases on the repo is the one
 * place that always exists for this project; the first release there is the
 * first public build. Change this line only, and both the hero button and the
 * Get the app section follow.
 */
export const DOWNLOAD_URL = "https://github.com/karume-lab/cue/releases/latest";

export const REPO_URL = "https://github.com/karume-lab/cue";

/**
 * Primary navigation. Blog and the legal pages are top-level so they are
 * reachable from every route and discoverable by crawlers.
 */
export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/blog", label: "Blog" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/copyright", label: "Copyright" },
] as const;
