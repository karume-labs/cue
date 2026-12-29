import { describe, expect, test } from "bun:test";

import { encodeClipToken } from "@/lib/share-clip-token";

import {
  buildShareTags,
  clipShareRoute,
  openLinkShareMeta,
  type ShareTag,
  shareAssetUrl,
} from "@/lib/share-preview";

const tagContent = (tags: ShareTag[], key: string): string | undefined =>
  tags.find((tag) => tag.property === key)?.content ??
  tags.find((tag) => tag.name === key)?.content;

describe("OG tags and preview routes (part 3)", () => {
  test("a clip route reads the token and builds clip OG tags with its note", () => {
    const token = encodeClipToken({
      title: "Fight Club",
      note: "The first rule",
      start: 120.25,
      end: 138.5,
      mode: "stream",
      hash: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
      mediaType: "movie",
      tmdbId: 550,
    });
    const route = clipShareRoute(token);

    expect(route.valid).toBe(true);
    expect(route.clip).toEqual({
      title: "Fight Club",
      note: "The first rule",
      start: 120.25,
      end: 138.5,
    });
    expect(route.imagePath).toBe(`share-card/clip/${token}?v=3`);
    expect(route.canonicalPath).toBe(`clip/${token}`);
    expect(route.deepLink).toBe(
      `cue://reel?shared=${encodeURIComponent(token)}`,
    );

    const share = openLinkShareMeta({
      meta: {
        n: "Fight Club",
        k: "movie",
        y: 1999,
        r: 8.4,
        d: 139,
        g: "Drama",
        o: "A ticking-time-bomb insomniac.",
        p: "/fight-club-poster.jpg",
      },
      clip: route.clip,
      valid: route.valid,
    });
    expect(share.title).toBe("Fight Club (1999)");
    expect(share.description).toContain("The first rule");
    expect(share.description).toContain("A ticking-time-bomb insomniac.");
    expect(share.ogType).toBe("video.movie");

    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      imageAlt: share.imageAlt,
      ogType: share.ogType,
    });
    expect(tagContent(tags, "og:title")).toBe("Fight Club (1999) · Cue");
    expect(tagContent(tags, "og:url")).toBe(
      `https://cue.karume.one/clip/${token}`,
    );
    expect(tagContent(tags, "og:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
  });

  test("a clip without TMDB metadata uses the clip title and default card", () => {
    const token = encodeClipToken({
      title: "Offline clip",
      note: "A note from the app",
      start: 5,
      end: 12,
    });
    const route = clipShareRoute(token);
    expect(route.valid).toBe(true);
    expect(route.imagePath).toBe(`share-card/clip/${token}?v=3`);

    const share = openLinkShareMeta({
      clip: route.clip,
      valid: route.valid,
    });
    expect(share.title).toBe("Offline clip");
    expect(share.description).toBe("A note from the app");
    expect(share.ogType).toBe("website");

    const tags = buildShareTags({
      title: `${share.title} · Cue`,
      description: share.description,
      canonical: new URL(
        shareAssetUrl(route.canonicalPath) ?? "",
        "https://cue.karume.one",
      ),
      image: shareAssetUrl(route.imagePath),
      ogType: share.ogType,
    });
    expect(tagContent(tags, "og:image")).toBe(
      `https://cue.karume.one/share-card/clip/${token}?v=3`,
    );
  });
});
