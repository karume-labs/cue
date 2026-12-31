import { describe, expect, mock, test } from "bun:test";

import type { Moment } from "@/stores/moments-store";

mock.module("react-native", () => ({
  Platform: { OS: "android" },
  Share: { share: async () => ({ action: "sharedAction" }) },
}));

const { momentShareUrl, decodeSharedMoment, mediaPath, shareUrlFor } =
  await import("@/lib/share");

const { decodeMomentToken } = await import("@/lib/share-moment-token");

const moment: Moment = {
  id: "moment-1",
  mediaId: "movie:550",
  mediaType: "movie",
  tmdbId: 550,
  title: "Fight Club",
  season: undefined,
  episode: undefined,
  startSeconds: 120.25,
  endSeconds: 138.5,
  path: "",
  exported: false,
  kind: "video",
  createdAt: "2026-12-26T00:00:00.000Z",
  note: "The first rule",
  mode: "stream",
  hash: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
  fileIndex: 2,
};

describe("short shared links", () => {
  test("movie, show and episode paths are short and readable", () => {
    expect(mediaPath("movie", 550)).toBe("/movie/550");
    expect(mediaPath("tv", 1396, undefined, undefined, "Breaking Bad")).toBe(
      "/tv/breaking-bad-1396",
    );
    expect(mediaPath("tv", 1396, 1, 2, "Breaking Bad")).toBe(
      "/tv/breaking-bad-1396/s1e2",
    );
    expect(shareUrlFor("/movie/550")).toBe("https://cue.karume.one/movie/550");
  });

  test("show slugs stay short and stay unique with the TMDB id suffix", () => {
    const longTitle =
      "The Lord of the Rings: The Rings of Power: The Very Long Subtitle";
    const slug = mediaPath("tv", 1396, undefined, undefined, longTitle);
    expect(slug.length).toBeLessThanOrEqual("/tv/".length + 48);
    expect(slug.endsWith("-1396")).toBe(true);
    expect(mediaPath("tv", 1397, undefined, undefined, longTitle)).not.toBe(
      slug,
    );
    expect(mediaPath("tv", 1396, undefined, undefined, "\u65ad\u7f6a")).toBe(
      "/tv/show-1396",
    );
  });

  test("a moment shares a short token path without the magnet", () => {
    const link = momentShareUrl(moment);
    expect(link.startsWith("https://cue.karume.one/moment/")).toBe(true);
    expect(link.length).toBeLessThan(180);
    expect(link).not.toContain("magnet");
    expect(link).not.toContain("?");

    const token = link.split("/moment/")[1];
    expect(decodeMomentToken(token)).toEqual({
      title: "Fight Club",
      note: "The first rule",
      start: 120.25,
      end: 138.5,
      mode: "stream",
      hash: moment.hash,
      fileIndex: 2,
      mediaType: "movie",
      tmdbId: 550,
    });

    const decoded = decodeSharedMoment(token);
    expect(decoded?.title).toBe("Fight Club");
    expect(decoded?.start).toBe(120.25);
    expect(decoded?.end).toBe(138.5);
    expect(decoded?.hash).toBe(moment.hash);
    expect(decoded?.magnet).toContain("magnet:?xt=urn:btih:");
    expect(decoded?.magnet).toContain(moment.hash);
  });

  test("an episode moment keeps its show ids and range", () => {
    const token = momentShareUrl({
      ...moment,
      mediaType: "tv",
      tmdbId: 1396,
      title: "Breaking Bad",
      season: 1,
      episode: 2,
      mode: "local",
      hash: undefined,
      fileIndex: undefined,
      downloadId: "tv:1396:abc",
      note: undefined,
    }).split("/moment/")[1];
    expect(decodeMomentToken(token)).toMatchObject({
      title: "Breaking Bad",
      mediaType: "tv",
      tmdbId: 1396,
      season: 1,
      episode: 2,
      mode: "local",
      downloadId: "tv:1396:abc",
      start: 120.25,
      end: 138.5,
    });
  });

  test("a photo moment shares a two second moment", () => {
    const token = momentShareUrl({
      ...moment,
      kind: "photo",
      startSeconds: 42,
      endSeconds: 42,
    }).split("/moment/")[1];
    expect(decodeMomentToken(token)).toMatchObject({ start: 42, end: 44 });
  });
});
