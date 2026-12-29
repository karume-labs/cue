import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { fetchTpbTorrents } from "@/services/torrents/providers/tpb";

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

const placeholder = (): TpbRow => ({
  id: "0",
  name: "No results returned",
  info_hash: "0000000000000000000000000000000000000000",
  seeders: "0",
  leechers: "0",
  size: "0",
  category: "0",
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

describe("apibay placeholder rows", () => {
  test("an empty apibay answer gives no torrents", async () => {
    respond = () => jsonResponse([placeholder()]);
    expect(await fetchTpbTorrents(show, 205)).toEqual([]);
  });

  test("a row with id 0 is dropped, even with a real hash", async () => {
    respond = () => jsonResponse([row({ id: "0" }), row({ id: "7" })]);
    const list = await fetchTpbTorrents(show, 205);
    expect(list.map((torrent) => torrent.hash)).toEqual([
      "abcdef0123456789abcdef0123456789abcdef01",
    ]);
  });

  test("rows with an all-zero or empty hash are dropped", async () => {
    respond = () =>
      jsonResponse([
        row({ id: "1", info_hash: "0".repeat(40) }),
        row({ id: "2", info_hash: "" }),
        row({ id: "3", info_hash: "A".repeat(40) }),
      ]);
    const list = await fetchTpbTorrents(show, 205);
    expect(list).toHaveLength(1);
    expect(list[0]?.hash).toBe("a".repeat(40));
  });
});
