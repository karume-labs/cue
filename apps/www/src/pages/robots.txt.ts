import type { APIRoute } from "astro";
import { SITE_URL } from "@/lib/constants";

// A route rather than a file in `public/` on purpose: the sitemap origin is
// the same constant that feeds canonical URLs, so the two cannot drift.
export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
