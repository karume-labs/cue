// @ts-check

import mdx from "@astrojs/mdx";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  // The deployed origin. Every canonical/OG URL and the sitemap derive from
  // this value, so it must stay in sync with SITE_URL in src/lib/constants.ts.
  site: "https://cue.karume.one",
  server: {
    port: 4321,
  },
  // Every page stays static except the shared-link preview and its OG image,
  // which render per request on Vercel.
  adapter: vercel(),
  // Guides are MDX so a post can drop in screenshots with tap markers, screen
  // recordings and notes without leaving the page.
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
    server: {
      // The legal markdown lives at the repo root in docs/. Let the dev server
      // read files outside apps/www so one copy renders on the site.
      fs: { allow: ["../.."] },
    },
  },
});
