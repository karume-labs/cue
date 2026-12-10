import { defineCollection } from "astro:content";
import { fileURLToPath } from "node:url";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Absolute path so the loader's `base` cannot be misread as relative to this
// file, the package root, or the CWD. Resolves to <repo>/docs.
const docsDir = fileURLToPath(new URL("../../../docs", import.meta.url));
const blogDir = fileURLToPath(new URL("./content/blog", import.meta.url));

/**
 * The privacy policy, terms and copyright notice are authored once, at the repo
 * root in `docs/`, so the engineering record and the published site can never
 * drift apart. If you edit a policy, edit `docs/` - the site picks it up on the
 * next build.
 */
const legal = defineCollection({
  loader: glob({
    pattern: ["PRIVACY.md", "TERMS.md", "COPYRIGHT.md"],
    base: docsDir,
  }),
});

/**
 * Guides that live with the site. MDX, so a post can place screenshots with tap
 * markers, short screen recordings and notes next to the words. Old `.md` posts
 * still load, so a guide can stay plain text when it needs no pictures.
 */
const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: blogDir }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      readingTime: z.string(),
      summary: z.string().optional(),
      /** Picture for the cards. Import it from src/assets so it is optimized. */
      cover: image().optional(),
      coverAlt: z.string().optional(),
    }),
});

export const collections = { legal, blog };
