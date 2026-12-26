import type { APIRoute } from "astro";
import { renderShareCard } from "@/lib/shareCard";
import type { ShareMeta } from "@/lib/shareMeta";
import { cardTargetForSegments } from "@/lib/sharePreview";
import { fetchMediaMeta } from "@/lib/tmdbMeta";

// Rendered per request from TMDB metadata, so shared link cards no longer put
// the title, overview, rating and image paths in the URL.
export const prerender = false;

const metaForCard = async (segments: string[]): Promise<ShareMeta | null> => {
  const target = cardTargetForSegments(segments);
  if (!target) return null;
  return fetchMediaMeta(target.mediaType, target.tmdbId, {
    season: target.season,
    episode: target.episode,
  });
};

export const GET: APIRoute = async ({ params }) => {
  const raw = params.path ?? "";
  const segments = raw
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
  return renderShareCard(meta);
};
