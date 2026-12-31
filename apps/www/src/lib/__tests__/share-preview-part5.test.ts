import { describe, expect, test } from "bun:test";

import { encodeMomentToken } from "@/lib/share-moment-token";

import { cardTargetForSegments, tvShareRoute } from "@/lib/share-preview";

describe("card path targets", () => {
  test("movie, show, episode and moment segments map to their TMDB request", () => {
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

    const tvMoment = encodeMomentToken({
      title: "Show moment",
      start: 10,
      end: 20,
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });
    expect(cardTargetForSegments(["moment", tvMoment])).toEqual({
      mediaType: "tv",
      tmdbId: 1396,
      season: 2,
      episode: 3,
    });

    const movieMoment = encodeMomentToken({
      title: "Movie moment",
      start: 10,
      end: 20,
      mediaType: "movie",
      tmdbId: 550,
    });
    expect(cardTargetForSegments(["moment", movieMoment])).toEqual({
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
      ["moment", "not-a-token"],
      ["unknown", "1"],
    ];
    for (const segments of badPaths) {
      expect(cardTargetForSegments(segments)).toBeNull();
    }
    expect(tvShareRoute("bad")).toEqual({ valid: false, deepLink: "" });
  });
});
