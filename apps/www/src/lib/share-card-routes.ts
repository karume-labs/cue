import { renderShareCard } from "@/lib/share-card";
import { parseShareMeta, type ShareMeta } from "@/lib/share-meta";
import { cardTargetForSegments } from "@/lib/share-preview";
import { fetchMediaMeta } from "@/lib/tmdb-meta";

// Rendered per request from TMDB metadata, so shared link cards no longer put
// the title, overview, rating and image paths in the URL.
const metaForCard = async (segments: string[]): Promise<ShareMeta | null> => {
  const target = cardTargetForSegments(segments);
  if (!target) return null;
  return fetchMediaMeta(target.mediaType, target.tmdbId, {
    season: target.season,
    episode: target.episode,
  });
};

export const getShareCardForPath = async (
  rawPath: string,
  url: URL,
): Promise<Response> => {
  const segments = rawPath
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
  let meta: ShareMeta | null = null;
  try {
    meta = await metaForCard(segments);
  } catch {
    meta = null;
  }
  // No TMDB key on the server: use the preview details the app put in the
  // `m` parameter instead of the plain brand card.
  if (!meta) {
    meta = parseShareMeta(url.searchParams.get("m"));
  }
  return renderShareCard(meta);
};

// Older links pass the preview details in the `m` query parameter. New links
// use /share-card/... and read the same details from TMDB.
export const getLegacyShareCard = (url: URL): Response =>
  renderShareCard(parseShareMeta(url.searchParams.get("m")));
