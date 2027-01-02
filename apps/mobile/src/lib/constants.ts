export const TMDB_API_BASE_URL = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
// TMDB asks every app that uses its data to show this credit and to link to
// the logo and attribution page: About shows both.
export const TMDB_ATTRIBUTION_URL =
  "https://www.themoviedb.org/about/logos-attribution";
// Guide on the landing page: how to create a TMDB API key. Shown on the
// onboarding key step and in Settings.
export const TMDB_GUIDE_URL = "https://cue.karume.one/blogs/get-tmdb-key";
// TVmaze fills the episodes TMDB does not list for a season. Its API terms ask
// for a credit and a link back: About shows both.
export const TVMAZE_URL = "https://www.tvmaze.com";
// There is no key in the build. The user enters it in onboarding and it lives
// in the secure store (see services/tmdb-key-store.ts), which is the only read.

// Movies-only torrent source (kept for movie downloads)
export const YTS_API_BASE_URL = "https://movies-api.accel.li/api/v2";

// TV/anime torrent search sources
export const THEPIRATEBAY_API_BASE_URL = "https://apibay.org";
export const NYAA_RSS_BASE_URL = "https://nyaa.si";
// EZTV mirrors (rotating) for TV episode torrents queried by imdb id
export const EZTV_API_BASE_URLS = [
  "https://eztvx.to/api",
  "https://eztv.re/api",
];

// Continue Watching - percent of runtime watched before a title is
// automatically added to / removed from the Continue Watching section.
// A small cut-in keeps a title that was stopped after a minute in the row.
export const CONTINUE_WATCHING_MIN_PERCENT = 1;
export const CONTINUE_WATCHING_MAX_PERCENT = 95; // beyond this = fully watched

export const APP_STORAGE_ID = "cue-app-storage";
// v2: bookmarks/downloads/watchHistory switched to composite string ids
// (`movie:<tmdbId>` / `tv:<tmdbId>`) with the TMDB-based unified media model.
// v3: downloads keyed per-torrent (`<mediaId>:<torrentHash>`) with DownloadState.id.
// v4 (in-place): watchHistory entries carry the full Movie so Continue Watching
// works for any watched title; legacy numeric entries are migrated in the store.
export const APP_STORAGE_NAME = "cue-storage-v3";

// The Android package name, used by the updater to open the right system page
// for "install unknown apps". Keep in step with app.json android.package.
export const APP_PACKAGE = "com.karume_labs.cue";

// The bottom bar floats: 58 high, 4 above the safe area, and a compact centred
// pill just wide enough for the four icons. Screens run to the bottom of the
// window and scroll behind the bar, so this is the clear space under their last
// item. On wide windows the tabs move to a side rail, so the bottom only keeps
// the safe area and 16 of air.
export const TAB_BAR_HEIGHT = 58;
export const TAB_BAR_WIDTH = 264;
export const TAB_BAR_PADDING = 8;
export const TAB_BAR_MARGIN = 4;
export const tabBarSpace = (bottomInset: number, sideRail = false): number =>
  sideRail
    ? bottomInset + 16
    : TAB_BAR_HEIGHT + TAB_BAR_MARGIN + bottomInset + 16;

// Height of the overlay slot that holds the floating bar at the foot of the
// window. Screens use `tabContentBottom` to keep their last item reachable.
export const tabBarReserve = (bottomInset: number): number =>
  TAB_BAR_HEIGHT + TAB_BAR_MARGIN + bottomInset;

// Air under the last item of a tab screen so it scrolls above the floating
// bar. With the side rail the system inset and some air are enough.
export const tabContentBottom = (
  bottomInset: number,
  sideRail = false,
): number => (sideRail ? bottomInset + 24 : tabBarSpace(bottomInset));

// Floating buttons above the tab bar are 48 high. When two are shown together,
// the upper one starts this far above the lower one so they line up as a column.
export const FLOATING_BUTTON_HEIGHT = 48;
export const FLOATING_BUTTON_GAP = 12;
export const FLOATING_BUTTON_STACK_OFFSET =
  FLOATING_BUTTON_HEIGHT + FLOATING_BUTTON_GAP;

export const PORTFOLIO_URL = "https://karume.one";
export const ATTRIBUTION_URL = "https://labs.karume.one/attribution";
export const GITHUB_URL = "https://github.com/karume-labs";
// The Cue repository. Stars help other people find the app.
export const REPO_URL = "https://github.com/karume-labs/cue";
// Guide on the site: how to star the repo, with screenshots and a video.
export const STAR_GUIDE_URL = "https://cue.karume.one/blogs/how-to-star-cue";
// Guide on the site: why torrents can fail to play (seeds, peers, dead files).
export const TORRENTING_GUIDE_URL =
  "https://cue.karume.one/blogs/torrenting-and-piracy";
export const LINKEDIN_URL = "https://linkedin.com/in/daniel-karume";
export const TWITTER_URL = "https://twitter.com/karume_lab";
