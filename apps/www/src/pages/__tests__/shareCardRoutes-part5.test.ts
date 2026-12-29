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

const { getLegacyShareCard } = await import("@/lib/share-card-routes");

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

const requestLegacyCard = async (
  m: string | null,
): Promise<ShareMeta | null> => {
  rendered.length = 0;
  const url = new URL("https://cue.karume.one/share-card.png");
  if (m != null) url.searchParams.set("m", m);
  await getLegacyShareCard(url);
  expect(rendered.length).toBe(1);
  return rendered[0] ?? null;
};

describe("share card routes (part 5)", () => {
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
