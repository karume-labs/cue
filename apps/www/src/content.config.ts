import { defineCollection, z } from "astro:content";
import { fileURLToPath } from "node:url";
import { glob } from "astro/loaders";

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

/** Guides that live with the site, one Markdown file per post. */
const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: blogDir }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    readingTime: z.string(),
    summary: z.string().optional(),
  }),
});

export const collections = { legal, blog };
