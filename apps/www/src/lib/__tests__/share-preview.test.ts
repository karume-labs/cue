import { describe, expect, test } from "bun:test";

import {
  buildShareTags,
  cardTargetForSegments,
  episodeShareRoute,
  movieShareRoute,
  openLinkShareMeta,
  type ShareTag,
  shareAssetUrl,
  tvShareRoute,
} from "@/lib/share-preview";

const tagContent = (tags: ShareTag[], key: string): string | undefined =>
  tags.find((tag) => tag.property === key)?.content ??
  tags.find((tag) => tag.name === key)?.content;

describe("OG tags and preview routes", () => {
  test("a movie route builds movie OG tags and card URL", () => {
    const route = movieShareRoute("550");
    expect(route).toEqual({
      valid: true,
      tmdbId: 550,
      imagePath: "share-card/movie/550?v=3",
      canonicalPath: "movie/550",
      deepLink: "cue://media/movie/550",
      fallbackTitle: "Movie 550",
    });

    const meta = {
      n: "Fight Club",
      k: "movie" as const,
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama, Thriller",
      o: "A ticking-time-bomb insomniac.",
      p: "/fight-club-poster.jpg",
      b: "/fight-club-backdrop.jpg",
    };
    const share = openLinkShareMeta({
      meta,
      valid: route.valid,
      fallbackTitle: route.fallbackTitle,
    });
    expect(share.title).toBe("Fight Club (1999)");
    expect(share.ogType).toBe("video.movie");
    expect(share.imageAlt).toBe("Fight Club (1999) on Cue");
    expect(share.description).toContain("A ticking-time-bomb insomniac.");
    expect(share.description).toContain("8.4 / 10");
    expect(share.description).toContain("Drama, Thriller");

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
    expect(tagContent(tags, "og:type")).toBe("video.movie");
    expect(tagContent(tags, "og:url")).toBe("https://cue.karume.one/movie/550");
    expect(tagContent(tags, "og:image")).toBe(
      "https://cue.karume.one/share-card/movie/550?v=3",
    );
    expect(tagContent(tags, "og:image:width")).toBe("1200");
    expect(tagContent(tags, "og:image:height")).toBe("630");
    expect(tagContent(tags, "og:image:alt")).toBe("Fight Club (1999) on Cue");
    expect(tagContent(tags, "twitter:card")).toBe("summary_large_image");
    expect(tagContent(tags, "twitter:title")).toBe("Fight Club (1999) · Cue");
    expect(tagContent(tags, "twitter:image")).toBe(
      "https://cue.karume.one/share-card/movie/550?v=3",
    );
    expect(tagContent(tags, "twitter:image:height")).toBe("630");
  });

  test("a show slug route keeps the slug in canonical show and episode links", () => {
    const show = tvShareRoute("breaking-bad-1396");
    expect(show).toEqual({
      valid: true,
      tmdbId: 1396,
      imagePath: "share-card/tv/1396?v=3",
      canonicalPath: "tv/breaking-bad-1396",
      deepLink: "cue://media/tv/1396",
      fallbackTitle: "TV show 1396",
    });

    const episode = episodeShareRoute("breaking-bad-1396", "s2e3");
    expect(episode).toEqual({
      valid: true,
      tmdbId: 1396,
      season: 2,
      episode: 3,
      imagePath: "share-card/tv/1396/s2e3?v=3",
      canonicalPath: "tv/breaking-bad-1396/s2e3",
      deepLink: "cue://media/tv/1396?season=2&episode=3",
      fallbackTitle: "S2E3",
    });
    expect(cardTargetForSegments(["tv", "breaking-bad-1396"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
    });
    expect(cardTargetForSegments(["tv", "breaking-bad-1396", "s2e3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(tvShareRoute("breaking-bad")).toEqual({
      valid: false,
      deepLink: "",
    });
    expect(tvShareRoute("-1396")).toEqual({ valid: false, deepLink: "" });
    expect(tvShareRoute("breaking-bad-0")).toEqual({
      valid: false,
      deepLink: "",
    });
  });
});
