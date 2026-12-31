import { describe, expect, test } from "bun:test";
import type { ReelEntry } from "@/features/reels/types";
import { watchFullLabel, watchFullTarget } from "@/features/reels/watch-full";

const entry = (patch: Partial<ReelEntry>): ReelEntry => ({
  id: "moment-1",
  title: "Rio",
  start: 120,
  end: 150,
  liked: false,
  ...patch,
});

describe("watchFullTarget", () => {
  test("a stream movie opens the full movie in the player without a moment start", () => {
    const target = watchFullTarget(
      entry({ mediaType: "movie", tmdbId: 550, mode: "stream", hash: "abc" }),
    );
    expect(target).toEqual({
      kind: "player",
      label: "Watch full movie",
      mediaType: "movie",
      tmdbId: 550,
      params: expect.objectContaining({
        mode: "stream",
        hash: "abc",
      }),
    });
    if (target?.kind !== "player") throw new Error("expected a player target");
    expect(decodeURIComponent(target.params.magnet)).toContain(
      "magnet:?xt=urn:btih:abc",
    );
    expect(target.params.startAt).toBeUndefined();
  });

  test("a local episode keeps its episode and file, with no moment start", () => {
    const target = watchFullTarget(
      entry({
        mediaType: "tv",
        tmdbId: 1396,
        season: 2,
        episode: 3,
        fileIndex: 4,
        mode: "local",
        downloadId: "movie:1:xyz",
        path: "/moments/cut.mp4",
      }),
    );
    expect(target).toEqual({
      kind: "player",
      label: "Watch full episode",
      mediaType: "tv",
      tmdbId: 1396,
      params: {
        season: "2",
        episode: "3",
        fileIndex: "4",
        mode: "local",
        downloadId: "movie:1:xyz",
      },
    });
  });

  test("a moment without a source opens the title page", () => {
    expect(
      watchFullTarget(
        entry({
          mediaType: "tv",
          tmdbId: 1396,
          season: 2,
          episode: 3,
          path: "/moments/cut.mp4",
        }),
        1234,
      ),
    ).toEqual({
      kind: "detail",
      label: "Watch full episode",
      mediaType: "tv",
      tmdbId: 1396,
      params: { season: "2", episode: "3", focus: "1234" },
    });
    expect(
      watchFullTarget(
        entry({ mediaType: "movie", tmdbId: 550, path: "/moments/cut.mp4" }),
      ),
    ).toEqual({
      kind: "detail",
      label: "Watch full movie",
      mediaType: "movie",
      tmdbId: 550,
      params: {},
    });
  });

  test("a moment with no title has no end button", () => {
    expect(watchFullTarget(entry({ mode: "stream", hash: "abc" }))).toBeNull();
    expect(watchFullLabel({ tmdbId: 0 })).toBeNull();
  });

  test("a show without an episode label says show", () => {
    expect(watchFullLabel({ mediaType: "tv", tmdbId: 1399 })).toBe(
      "Watch full show",
    );
  });
});
