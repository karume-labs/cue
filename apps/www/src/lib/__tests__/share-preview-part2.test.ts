import { describe, expect, test } from "bun:test";

import {
  buildShareTags,
  episodeShareRoute,
  openLinkShareMeta,
  type ShareTag,
  shareAssetUrl,
  tvShareRoute,
} from "@/lib/share-preview";

const tagContent = (tags: ShareTag[], key: string): string | undefined =>
  tags.find((tag) => tag.property === key)?.content ??
  tags.find((tag) => tag.name === key)?.content;

describe("OG tags and preview routes (part 2)", () => {
  test("legacy numeric show links still work", () => {
    expect(tvShareRoute("1396")).toMatchObject({
      valid: true,
      tmdbId: 1396,
      canonicalPath: "tv/1396",
    });
    expect(episodeShareRoute("1396", "s2e3")).toMatchObject({
      valid: true,
      tmdbId: 1396,
      canonicalPath: "tv/1396/s2e3",
    });
  });

  test("an episode route builds the episode label, card path and TV OG tags", () => {
    const route = episodeShareRoute("1396", "s2e3");
    expect(route).toEqual({
      valid: true,
      tmdbId: 1396,
      season: 2,
      episode: 3,
      imagePath: "share-card/tv/1396/s2e3?v=3",
      canonicalPath: "tv/1396/s2e3",
      deepLink: "cue://media/tv/1396?season=2&episode=3",
      fallbackTitle: "S2E3",
    });

    const meta = {
      n: "Breaking Bad · S2E3",
      k: "tv" as const,
      y: 2008,
      r: 9.1,
      d: 48,
      g: "Drama, Crime",
      o: "Episode overview",
      p: "/breaking-bad-poster.jpg",
      b: "/episode-still.jpg",
    };
    const share = openLinkShareMeta({
      meta,
      valid: route.valid,
      fallbackTitle: route.fallbackTitle,
    });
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

    expect(share.title).toBe("Breaking Bad · S2E3 (2008)");
    expect(share.ogType).toBe("video.tv_show");
    expect(tagContent(tags, "og:title")).toBe(
      "Breaking Bad · S2E3 (2008) · Cue",
    );
    expect(tagContent(tags, "og:type")).toBe("video.tv_show");
    expect(tagContent(tags, "og:url")).toBe(
      "https://cue.karume.one/tv/1396/s2e3",
    );
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/share-card/tv/1396/s2e3?v=3",
    );
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/share-card/tv/1396/s2e3?v=3",
    );
    expect(tagContent(tags, "og:image:alt")).toBe(
      "Breaking Bad · S2E3 (2008) on Cue",
    );
    expect(episodeShareRoute("1396", "s0e3")).toEqual({
      valid: false,
      deepLink: "",
    });
  });
});
