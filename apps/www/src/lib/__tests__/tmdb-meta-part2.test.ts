import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";

import { fetchMediaMeta } from "@/lib/tmdb-meta";

let tmdbEnv = {
  apiBaseURL: "https://api.themoviedb.org/3",
  apiKey: "test-key",
  accessToken: "",
};

mock.module("@/env", () => ({
  getGithubToken: () => undefined,
  getTmdbEnv: () => tmdbEnv,
}));

const originalFetch = globalThis.fetch;

let apiResponses = new Map<string, unknown>();

let fetchCalls: { url: URL; headers: Record<string, string> }[] = [];

const installFetch = () => {
  const fetchStub: typeof fetch = async (input, init) => {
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
  };
  globalThis.fetch = fetchStub;
};

describe("TMDB metadata mapping (part 2)", () => {
  beforeEach(() => {
    apiResponses = new Map();
    fetchCalls = [];
    tmdbEnv = {
      apiBaseURL: "https://api.themoviedb.org/3",
      apiKey: "test-key",
      accessToken: "",
    };
    installFetch();
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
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
});
