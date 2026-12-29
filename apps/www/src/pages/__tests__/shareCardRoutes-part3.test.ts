import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";

import { encodeClipToken } from "@/lib/share-clip-token";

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

describe("share card routes (part 3)", () => {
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
});
