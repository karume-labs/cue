import type { APIRoute } from "astro";
import { ANDROID_PACKAGE_NAME, SITE_NAME } from "@/lib/constants";
import { SITE_DESCRIPTION } from "@/lib/seo";

// The install surface mirrors the icons already linked in `SeoHead.astro`.
// Keeping it a route means the name, description, and theme colour stay tied
// to the same constants as the rendered page instead of a stale copy.
const MANIFEST = {
  name: SITE_NAME,
  short_name: SITE_NAME,
  description: SITE_DESCRIPTION,
  id: "/",
  start_url: "/",
  scope: "/",
  display: "standalone",
  // Lets Chrome's getInstalledRelatedApps() match the Android app. The app
  // declares the same site through plugins/with-asset-statements.ts.
  related_applications: [{ platform: "play", id: ANDROID_PACKAGE_NAME }],
  background_color: "#0a0a0b",
  theme_color: "#0a0a0b",
  lang: "en",
  dir: "ltr",
  icons: [
    { src: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    { src: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    { src: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
    {
      src: "/android-chrome-192x192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/android-chrome-512x512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
  ],
};

export const GET: APIRoute = () =>
  new Response(JSON.stringify(MANIFEST, null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
