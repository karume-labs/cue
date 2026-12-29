import { describe, expect, test } from "bun:test";

import { encodeClipToken } from "@/lib/share-clip-token";

import { cardTargetForSegments, tvShareRoute } from "@/lib/share-preview";

describe("card path targets", () => {
  test("movie, show, episode and clip segments map to their TMDB request", () => {
    expect(cardTargetForSegments(["movie", "550"])).toEqual({
      mediaType: "movie",
      tmdbId: 550,
    });
    expect(cardTargetForSegments(["tv", "1396"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
    });
    expect(cardTargetForSegments(["tv", "1396", "s2e3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(cardTargetForSegments(["tv", "1396", "S2E3"])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });

    const tvClip = encodeClipToken({
      title: "Show clip",
      start: 10,
      end: 20,
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(cardTargetForSegments(["clip", tvClip])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });

    const movieClip = encodeClipToken({
      title: "Movie clip",
      start: 10,
      end: 20,
      mediaType: "movie",
      tmdbId: 550,
    });
    expect(cardTargetForSegments(["clip", movieClip])).toEqual({
      mediaType: "movie",
      tmdbId: 550,
    });
  });

  test("bad card segments return null", () => {
    const badPaths = [
      [],
      ["movie"],
      ["movie", "abc"],
      ["movie", "0"],
      ["tv", "1396", "e3"],
      ["tv", "1396", "s0e3"],
      ["tv", "1396", "s2e3", "extra"],
      ["clip", "not-a-token"],
      ["unknown", "1"],
    ];
    for (const segments of badPaths) {
      expect(cardTargetForSegments(segments)).toBeNull();
    }
    expect(tvShareRoute("bad")).toEqual({ valid: false, deepLink: "" });
  });
});
