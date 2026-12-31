export interface DeepLinkRoute {
  pathname: string;
  params?: Record<string, string>;
}

const queryFrom = (query: string): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const pair of query.split("&")) {
    if (!pair) continue;
    const index = pair.indexOf("=");
    const rawKey = index >= 0 ? pair.slice(0, index) : pair;
    const rawValue = index >= 0 ? pair.slice(index + 1) : "";
    const key = decodeURIComponent(rawKey.replace(/\+/g, " "));
    const value = decodeURIComponent(rawValue.replace(/\+/g, " "));
    if (key) result[key] = value;
  }
  return result;
};

const positiveInt = (value: string | undefined): number | null => {
  if (!value || !/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const episodeFromPath = (
  segment: string | undefined,
): { season: number; episode: number } | null => {
  const match = /^s(\d{1,3})e(\d{1,4})$/i.exec(segment ?? "");
  if (!match) return null;
  const season = Number(match[1]);
  const episode = Number(match[2]);
  if (season < 1 || episode < 1) return null;
  return { season, episode };
};

/**
 * Routes the app's own cue:// links for cold and warm starts.
 * - cue://media/<type>/<id> opens the title detail screen.
 * - cue://media/tv/<id>?season=<n>&episode=<n> (or /s<n>e<n>) also selects the
 *   season and scrolls to the episode.
 * - cue://downloads?downloadId=<id> opens the Downloads view in the Library tab.
 * - cue://reel?shared=<token> opens the reels view on the shared moment. The
 *   token carries the moment timeframe, title and source.
 * Returns null for links the app does not handle, so other handlers can run.
 */
export const deepLinkRoute = (
  url: string,
  now: number = Date.now(),
): DeepLinkRoute | null => {
  if (typeof url !== "string") return null;
  const match = /^cue:\/\/\/?([^#]*)/i.exec(url.trim());
  if (!match) return null;
  const [pathPart, queryPart = ""] = match[1].split("#")[0].split("?");
  const segments = pathPart
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  const [head, ...rest] = segments;

  if (head === "media" && (rest[0] === "movie" || rest[0] === "tv")) {
    const id = rest[1];
    if (!id) return null;
    if (rest[0] === "tv") {
      const query = queryFrom(queryPart);
      const season = positiveInt(query.season);
      const episode = positiveInt(query.episode);
      const target =
        season != null && episode != null
          ? { season, episode }
          : episodeFromPath(rest[2]);
      if (target) {
        return {
          pathname: `/media/tv/${id}`,
          params: {
            season: String(target.season),
            episode: String(target.episode),
            // A fresh value per tap so the same link scrolls and flashes again.
            focus: String(now),
          },
        };
      }
    }
    return { pathname: `/media/${rest[0]}/${id}` };
  }

  if (head === "downloads" && rest.length === 0) {
    const query = queryFrom(queryPart);
    const params: Record<string, string> = { tab: "downloads" };
    const downloadId = query.downloadId;
    if (downloadId) params.downloadId = downloadId;
    // A fresh value per tap so the same item highlights again.
    params.focus = String(now);
    return { pathname: "/(tabs)/library", params };
  }

  // Home screen widget links: cue://library?tab=downloads.
  if (head === "library" && rest.length === 0) {
    return { pathname: "/(tabs)/library", params: queryFrom(queryPart) };
  }

  // Shared moment links: cue://reel?shared=<token> opens the moment in the reel.
  if (head === "reel" && rest.length === 0) {
    return { pathname: "/reel", params: queryFrom(queryPart) };
  }

  return null;
};
