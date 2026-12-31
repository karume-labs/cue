import { describe, expect, test } from "bun:test";

import {
  buildShareTags,
  momentShareRoute,
  openLinkShareMeta,
  type ShareTag,
} from "@/lib/share-preview";

const tagContent = (tags: ShareTag[], key: string): string | undefined =>
  tags.find((tag) => tag.property === key)?.content ??
  tags.find((tag) => tag.name === key)?.content;

describe("OG tags and preview routes (part 4)", () => {
  test("an invalid moment route has no card URL and default OG tags", () => {
    const route = momentShareRoute("not-a-token");
    expect(route.valid).toBe(false);
    expect(route.payload).toBeNull();
    expect(route.moment).toBeNull();
    expect(route.imagePath).toBeUndefined();
    expect(route.canonicalPath).toBeUndefined();
    expect(route.deepLink).toBe("");

    const share = openLinkShareMeta({ valid: false });
    expect(share).toEqual({
      title: "Open in Cue",
      description: "Open a shared movie, show or episode in the Cue app.",
      imageAlt: undefined,
      ogType: "website",
    });
    const tags = buildShareTags({
      title: "Open in Cue · Cue",
      description: share.description,
      canonical: new URL("https://cue.karume.one/moment/not-a-token"),
    });
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/og.png?v=3",
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/twitter.png?v=3",
    );
    expect(tagContent(tags, "og:image:width")).toBe("1200");
    expect(tagContent(tags, "og:image:height")).toBe("630");
    expect(tagContent(tags, "twitter:image:width")).toBe("1200");
    expect(tagContent(tags, "twitter:image:height")).toBe("630");
  });
});
