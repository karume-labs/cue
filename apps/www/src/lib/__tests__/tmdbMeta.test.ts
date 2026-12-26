import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { fetchMediaMeta } from "../tmdbMeta";

const originalFetch = globalThis.fetch;
let apiResponses = new Map<string, unknown>();
let fetchCalls: { url: URL; headers: Record<string, string> }[] = [];

const installFetch = () => {
  globalThis.fetch = (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const url = new URL(rawUrl);
    const headers: Record<string, string> = {};
    if (init?.headers instanceof Headers) {
      init.headers.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(init?.headers)) {
      for (const [key, value] of init.headers) headers[key] = value;
    } else if (init?.headers) {
      for (const [key, value] of Object.entries(init.headers)) {
        headers[key] = value;
      }
    }
    fetchCalls.push({ url, headers });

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

describe("TMDB metadata mapping", () => {
  beforeEach(() => {
    apiResponses = new Map();
    fetchCalls = [];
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

  test("maps a movie from the official API without fetching a TMDB page", async () => {
    apiResponses.set("/movie/550", {
      title: "Fight Club",
      release_date: "1999-10-15",
      runtime: 139,
      vote_average: 8.44,
      genres: [{ name: "Drama" }, { name: "Thriller" }],
      overview: "A ticking-time-bomb insomniac and a slippery soap salesman.",
      poster_path: "/fight-club-poster.jpg",
      backdrop_path: "/fight-club-backdrop.jpg",
    });

    const meta = await fetchMediaMeta("movie", 550);

    expect(meta).toEqual({
      n: "Fight Club",
      k: "movie",
      y: 1999,
      r: 8.4,
      d: 139,
      g: "Drama, Thriller",
      o: "A ticking-time-bomb insomniac and a slippery soap salesman.",
      p: "/fight-club-poster.jpg",
      b: "/fight-club-backdrop.jpg",
    });
    expect(fetchCalls.length).toBe(1);
    const call = fetchCalls[0];
    expect(call?.url.pathname).toBe("/3/movie/550");
    expect(call?.url.searchParams.get("language")).toBe("en-US");
    expect(call?.url.searchParams.get("api_key")).toBe("test-key");
    expect(call?.headers.Accept).toBe("application/json");
    expect(call?.headers.Authorization).toBeUndefined();
  });

  test("maps an episode with episode rating, runtime, summary and still", async () => {
    apiResponses.set("/tv/1396", {
      name: "Breaking Bad",
      first_air_date: "2008-01-20",
      episode_run_time: [47],
      vote_average: 8.9,
      genres: [{ name: "Drama" }, { name: "Crime" }],
      overview: "Show overview",
      poster_path: "/breaking-bad-poster.jpg",
      backdrop_path: "/breaking-bad-backdrop.jpg",
    });
    apiResponses.set("/tv/1396/season/2/episode/3", {
      runtime: 48,
      vote_average: 9.12,
      overview: "Episode overview",
      still_path: "/episode-still.jpg",
    });

    const meta = await fetchMediaMeta("tv", 1396, { season: 2, episode: 3 });

    expect(meta).toEqual({
      n: "Breaking Bad · S2E3",
      k: "tv",
      y: 2008,
      r: 9.1,
      d: 48,
      g: "Drama, Crime",
      o: "Episode overview",
      p: "/breaking-bad-poster.jpg",
      b: "/episode-still.jpg",
    });
    expect(fetchCalls.map((call) => call.url.pathname)).toEqual([
      "/3/tv/1396",
      "/3/tv/1396/season/2/episode/3",
    ]);
  });

  test("falls back to show details when episode data is missing", async () => {
    apiResponses.set("/tv/1397", {
      name: "Fallback Show",
      first_air_date: "2020-05-01",
      episode_run_time: [],
      last_episode_to_air: { runtime: 42 },
      vote_average: 7.81,
      genres: [{ name: "Comedy" }],
      overview: "Show overview",
      poster_path: "/fallback-poster.jpg",
      backdrop_path: "/fallback-backdrop.jpg",
    });
    apiResponses.set("/tv/1397/season/1/episode/2", {});

    const meta = await fetchMediaMeta("tv", 1397, { season: 1, episode: 2 });

    expect(meta).toEqual({
      n: "Fallback Show · S1E2",
      k: "tv",
      y: 2020,
      r: 7.8,
      d: 42,
      g: "Comedy",
      o: "Show overview",
      p: "/fallback-poster.jpg",
      b: "/fallback-backdrop.jpg",
    });
  });

  test("uses the read access token as a bearer header when no API key is set", async () => {
    delete process.env.TMDB_API_KEY;
    process.env.TMDB_READ_ACCESS_TOKEN = "test-token";
    apiResponses.set("/movie/552", {
      title: "Token Movie",
      release_date: "2001-01-01",
    });

    const meta = await fetchMediaMeta("movie", 552);

    expect(meta?.n).toBe("Token Movie");
    expect(fetchCalls.length).toBe(1);
    expect(fetchCalls[0]?.url.searchParams.get("api_key")).toBeNull();
    expect(fetchCalls[0]?.headers.Authorization).toBe("Bearer test-token");
  });

  test("returns null without a key and never fetches a TMDB page", async () => {
    delete process.env.TMDB_API_KEY;
    delete process.env.TMDB_READ_ACCESS_TOKEN;
    delete process.env.TMDB_BEARER_TOKEN;

    const meta = await fetchMediaMeta("movie", 9999);

    expect(meta).toBeNull();
    expect(fetchCalls.length).toBe(0);
  });
});
