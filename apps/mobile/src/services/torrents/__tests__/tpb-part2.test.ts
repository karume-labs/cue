import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { fetchTpbTvTorrents } from "@/services/torrents/providers/tpb";

import type { Movie } from "@/types/movie";

const show = {
  id: "tv:9823",
  mediaType: "tv",
  tmdbId: 9823,
  title: "Carrossel",
  year: 2012,
  genres: [],
  language: "pt",
  numberOfSeasons: 1,
  torrents: [],
} as Movie;

interface TpbRow {
  id: string;
  name: string;
  info_hash: string;
  seeders: string;
  leechers: string;
  size: string;
  category: string;
}

const row = (overrides: Partial<TpbRow> = {}): TpbRow => ({
  id: "42",
  name: "Carrossel Capitulo 01",
  info_hash: "ABCDEF0123456789ABCDEF0123456789ABCDEF01",
  seeders: "12",
  leechers: "3",
  size: "734003200",
  category: "205",
  ...overrides,
});

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const originalFetch = globalThis.fetch;

let requested: string[] = [];

let respond: (url: string) => Response;

beforeEach(() => {
  requested = [];
  respond = () => jsonResponse([]);
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    requested.push(url);
    return respond(url);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const categoryOf = (url: string): string | null =>
  new URL(url).searchParams.get("cat");

describe("TV search categories", () => {
  test("fetchTpbTvTorrents queries both 205 and 208", async () => {
    respond = () => jsonResponse([row()]);
    await fetchTpbTvTorrents(show);
    expect(requested).toHaveLength(2);
    for (const url of requested) {
      expect(new URL(url).searchParams.get("q")).toBe("Carrossel");
    }
    expect(requested.map(categoryOf).sort()).toEqual(["205", "208"]);
  });

  test("a season query keeps the season word in both categories", async () => {
    await fetchTpbTvTorrents(show, 3);
    expect(requested).toHaveLength(2);
    for (const url of requested) {
      expect(new URL(url).searchParams.get("q")).toBe("Carrossel S03");
    }
    expect(requested.map(categoryOf).sort()).toEqual(["205", "208"]);
  });

  test("results from both categories are kept", async () => {
    respond = (url) =>
      jsonResponse(
        categoryOf(url) === "205"
          ? [row({ id: "1", info_hash: "1".repeat(40) })]
          : [row({ id: "2", info_hash: "2".repeat(40) })],
      );
    const list = await fetchTpbTvTorrents(show);
    expect(list.map((torrent) => torrent.hash).sort()).toEqual([
      "1".repeat(40),
      "2".repeat(40),
    ]);
  });
});
