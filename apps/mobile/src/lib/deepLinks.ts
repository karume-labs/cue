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

/**
 * Routes the app's own cue:// links for cold and warm starts.
 * - cue://media/<type>/<id> opens the title detail screen.
 * - cue://downloads?downloadId=<id> opens the Downloads view in the Library tab.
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

  return null;
};
