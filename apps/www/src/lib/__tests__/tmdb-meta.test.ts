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

describe("TMDB metadata mapping", () => {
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
});
