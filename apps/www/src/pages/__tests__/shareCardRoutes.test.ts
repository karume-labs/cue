import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import { encodeClipToken } from "@/lib/shareClipToken";
import type { ShareMeta } from "@/lib/shareMeta";

const rendered: (ShareMeta | null)[] = [];

mock.module("@/lib/shareCard", () => ({
  renderShareCard: (meta: ShareMeta | null) => {
    rendered.push(meta);
    return meta;
  },
}));

const { GET: shareCardGet } = await import("../share-card/[...path]");
const { GET: legacyCardGet } = await import("../share-card.png");

const originalFetch = globalThis.fetch;
let apiResponses = new Map<string, unknown>();
let fetchPaths: string[] = [];

const installFetch = () => {
  globalThis.fetch = (async (input: string | URL | Request) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const url = new URL(rawUrl);
    fetchPaths.push(url.pathname);
    const apiPath = url.pathname.replace(/^\/3/, "");
    const payload = apiResponses.get(apiPath);
    if (payload === undefined) {
      return new Response(JSON.stringify({ status_message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as unknown as typeof fetch;
};

const requestCard = async (path: string): Promise<ShareMeta | null> => {
  rendered.length = 0;
  await shareCardGet({
    params: { path },
  } as unknown as Parameters<typeof shareCardGet>[0]);
  expect(rendered.length).toBe(1);
  return rendered[0] ?? null;
};

const requestLegacyCard = async (
  m: string | null,
): Promise<ShareMeta | null> => {
  rendered.length = 0;
  const url = new URL("https://cue.karume.one/share-card.png");
  if (m != null) url.searchParams.set("m", m);
  await legacyCardGet({
    url,
  } as unknown as Parameters<typeof legacyCardGet>[0]);
  expect(rendered.length).toBe(1);
  return rendered[0] ?? null;
};

describe("share card routes", () => {
  beforeEach(() => {
    rendered.length = 0;
    apiResponses = new Map();
    fetchPaths = [];
    process.env.TMDB_API_KEY = "test-key";
    delete process.env.TMDB_READ_ACCESS_TOKEN;
    delete process.env.TMDB_BEARER_TOKEN;
    delete process.env.TMDB_API_BASE_URL;
    installFetch();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
    delete process.env.TMDB_API_KEY;
    delete process.env.TMDB_READ_ACCESS_TOKEN;
    delete process.env.TMDB_BEARER_TOKEN;
    delete process.env.TMDB_API_BASE_URL;
  });

  test("movie card path renders the movie metadata card", async () => {
    apiResponses.set("/movie/700", {
      title: "Card Movie",
      release_date: "2005-03-01",
      runtime: 120,
      vote_average: 7.5,
      genres: [{ name: "Action" }],
      overview: "A card movie overview",
      poster_path: "/card-poster.jpg",
      backdrop_path: "/card-backdrop.jpg",
    });

    const card = await requestCard("movie/700");

    expect(card).toEqual({
      n: "Card Movie",
      k: "movie",
      y: 2005,
      r: 7.5,
      d: 120,
      g: "Action",
      o: "A card movie overview",
      p: "/card-poster.jpg",
      b: "/card-backdrop.jpg",
    });
    expect(fetchPaths).toEqual(["/3/movie/700"]);
  });

  test("episode card path renders the show with episode details", async () => {
    apiResponses.set("/tv/701", {
      name: "Card Show",
      first_air_date: "2010-01-01",
      episode_run_time: [45],
      vote_average: 8,
      genres: [{ name: "Drama" }],
      overview: "Show overview",
      poster_path: "/show-poster.jpg",
      backdrop_path: "/show-backdrop.jpg",
    });
    apiResponses.set("/tv/701/season/1/episode/2", {
      runtime: 47,
      vote_average: 8.6,
      overview: "Episode overview",
      still_path: "/episode-still.jpg",
    });

    const card = await requestCard("tv/701/s1e2");

    expect(card).toEqual({
      n: "Card Show · S1E2",
      k: "tv",
      y: 2010,
      r: 8.6,
      d: 47,
      g: "Drama",
      o: "Episode overview",
      p: "/show-poster.jpg",
      b: "/episode-still.jpg",
    });
    expect(fetchPaths).toEqual(["/3/tv/701", "/3/tv/701/season/1/episode/2"]);
  });

  test("clip card path reads the media ids and episode from the token", async () => {
    apiResponses.set("/tv/702", {
      name: "Clip Show",
      first_air_date: "2012-04-05",
      episode_run_time: [44],
      vote_average: 8.1,
      genres: [{ name: "Mystery" }],
      overview: "Clip show overview",
      poster_path: "/clip-show-poster.jpg",
      backdrop_path: "/clip-show-backdrop.jpg",
    });
    apiResponses.set("/tv/702/season/3/episode/4", {
      runtime: 49,
      vote_average: 9,
      overview: "Clip episode overview",
      still_path: "/clip-episode-still.jpg",
    });
    const token = encodeClipToken({
      title: "Clip Title",
      note: "A note",
      start: 30,
      end: 40,
      mode: "local",
      hash: "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678",
      mediaType: "tv",
      tmdbId: 702,
      season: 3,
      episode: 4,
    });

    const card = await requestCard(`clip/${token}`);

    expect(card).toEqual({
      n: "Clip Show · S3E4",
      k: "tv",
      y: 2012,
      r: 9,
      d: 49,
      g: "Mystery",
      o: "Clip episode overview",
      p: "/clip-show-poster.jpg",
      b: "/clip-episode-still.jpg",
    });
    expect(fetchPaths).toEqual(["/3/tv/702", "/3/tv/702/season/3/episode/4"]);
  });

  test("invalid card paths render the default card without fetching", async () => {
    for (const path of [
      "movie/abc",
      "tv/701/s1e2/extra",
      "clip/not-a-token",
      "unknown/1",
    ]) {
      const card = await requestCard(path);
      expect(card).toBeNull();
    }
    expect(fetchPaths).toEqual([]);
  });

  test("legacy card query parses old metadata without fetching", async () => {
    const oldMeta = JSON.stringify({
      n: "Old Movie",
      k: "movie",
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama",
      o: "Old overview",
      p: "/old-poster.jpg",
    });

    const card = await requestLegacyCard(oldMeta);

    expect(card).toEqual({
      n: "Old Movie",
      k: "movie",
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama",
      o: "Old overview",
      p: "/old-poster.jpg",
    });
    expect(fetchPaths).toEqual([]);
  });
});
