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

describe("TMDB metadata mapping (part 3)", () => {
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
    tmdbEnv = {
      apiBaseURL: "https://api.themoviedb.org/3",
      apiKey: "",
      accessToken: "test-token",
    };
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
    tmdbEnv = {
      apiBaseURL: "https://api.themoviedb.org/3",
      apiKey: "",
      accessToken: "",
    };

    const meta = await fetchMediaMeta("movie", 9999);

    expect(meta).toBeNull();
    expect(fetchCalls.length).toBe(0);
  });
});
