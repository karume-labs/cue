const TAB_DESTINATIONS: Record<string, string> = {
  discover: "Home",
  library: "Library",
  clips: "Clips",
  settings: "Settings",
};

const PAGE_DESTINATIONS: Record<string, string> = {
  search: "Search",
  history: "Watch History",
  liked: "Liked Shows",
  "continue-watching": "Continue Watching",
  cues: "Cues",
  playlists: "Playlists",
  reel: "Reels",
  "advanced-search": "Advanced Search",
  settings: "Settings",
};

const SETTINGS_DESTINATIONS: Record<string, string> = {
  about: "About",
  attributions: "Karume Labs",
  storage: "Storage",
};

const routePath = (href: unknown): string => {
  if (typeof href === "string") return href;
  if (typeof href === "object" && href !== null && "pathname" in href) {
    const path = href.pathname;
    if (typeof path === "string") return path;
  }
  return "";
};

// The label a navigation button announces in its "Opening ..." toast.
export const destinationForRoute = (href: unknown): string | null => {
  const raw = routePath(href);
  if (!raw) return null;
  const path = raw.split(/[?#]/, 1)[0] ?? raw;
  const segments = path
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== "(tabs)");
  const first = segments[0];
  if (!first) return "Home";
  if (first === "media") {
    if (segments[segments.length - 1] === "sources") return "sources";
    if (segments.includes("season")) return "episodes";
    return "title details";
  }
  if (first === "player") return "player";
  if (first === "similar") return "More Like This";
  if (first === "playlist") return "playlist";
  if (first === "library" && raw.includes("tab=downloads")) return "Downloads";
  if (first === "settings") {
    return SETTINGS_DESTINATIONS[segments[1] ?? ""] ?? "Settings";
  }
  return TAB_DESTINATIONS[first] ?? PAGE_DESTINATIONS[first] ?? null;
};
