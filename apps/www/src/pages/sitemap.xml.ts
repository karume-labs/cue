import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { getReleases } from "@/data/github-releases";
import { SITE_URL } from "@/lib/constants";

// Every public route, with the change cadence a crawler should assume. Blog
// posts are read from the collection so a new file appears here by itself.
const ROUTES = [
  { path: "/", changeFrequency: "weekly", priority: "1.0" },
  { path: "/blogs", changeFrequency: "weekly", priority: "0.8" },
  { path: "/releases", changeFrequency: "weekly", priority: "0.7" },
  { path: "/privacy", changeFrequency: "monthly", priority: "0.3" },
  { path: "/terms", changeFrequency: "monthly", priority: "0.3" },
  { path: "/copyright", changeFrequency: "monthly", priority: "0.3" },
] as const;

export const GET: APIRoute = async () => {
  const posts = await getCollection("blog");
  const postRoutes = posts.map((post) => ({
    path: `/blogs/${post.id}`,
    changeFrequency: "monthly" as const,
    priority: "0.6",
  }));
  const releases = await getReleases();
  const releaseRoutes = releases.map((release) => ({
    path: release.siteUrl,
    changeFrequency: "monthly" as const,
    priority: "0.5",
  }));
  const lastModified = new Date().toISOString();
  const urls = [...ROUTES, ...postRoutes, ...releaseRoutes]
    .map(
      ({ path, changeFrequency, priority }) => `  <url>
    <loc>${new URL(path, SITE_URL)}</loc>
    <lastmod>${lastModified}</lastmod>
    <changefreq>${changeFrequency}</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
