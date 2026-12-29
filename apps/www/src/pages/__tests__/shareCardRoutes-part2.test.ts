import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";

import type { ShareMeta } from "@/lib/share-meta";

const rendered: (ShareMeta | null)[] = [];

let tmdbEnv = {
  apiBaseURL: "https://api.themoviedb.org/3",
  apiKey: "test-key",
  accessToken: "",
};

mock.module("@/env", () => ({
  getGithubToken: () => undefined,
  getTmdbEnv: () => tmdbEnv,
}));

mock.module("@/lib/share-card", () => ({
  renderShareCard: (meta: ShareMeta | null) => {
    rendered.push(meta);
    return meta;
  },
}));

const { getShareCardForPath } = await import("@/lib/share-card-routes");

const originalFetch = globalThis.fetch;

let apiResponses = new Map<string, unknown>();

let fetchPaths: string[] = [];

const installFetch = () => {
  const fetchStub: typeof fetch = async (input) => {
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
  };
  globalThis.fetch = fetchStub;
};

const requestCard = async (path: string): Promise<ShareMeta | null> => {
  rendered.length = 0;
  await getShareCardForPath(
    path,
    new URL(`https://cue.karume.one/share-card/${path}`),
  );
  expect(rendered.length).toBe(1);
  return rendered[0] ?? null;
};

describe("share card routes (part 2)", () => {
  beforeEach(() => {
    rendered.length = 0;
    apiResponses = new Map();
    fetchPaths = [];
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
});
