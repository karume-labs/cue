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

describe("share card routes", () => {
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
});
