import type { APIRoute } from "astro";
import { renderShareCard } from "@/lib/shareCard";
import { parseShareMeta } from "@/lib/shareMeta";

// Older links pass the preview details in the `m` query parameter. New links
// use /share-card/... and read the same details from TMDB.
export const prerender = false;

export const GET: APIRoute = ({ url }) =>
  renderShareCard(parseShareMeta(url.searchParams.get("m")));
