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

describe("share card routes (part 4)", () => {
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

  test("invalid card paths render the default card without fetching", async () => {
    for (const path of [
      "movie/abc",
      "tv/701/s1e2/extra",
      "moment/not-a-token",
      "unknown/1",
    ]) {
      const card = await requestCard(path);
      expect(card).toBeNull();
    }
    expect(fetchPaths).toEqual([]);
  });
});
