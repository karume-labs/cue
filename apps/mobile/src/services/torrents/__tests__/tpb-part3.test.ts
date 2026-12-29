import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { fetchTpbTvTorrents } from "@/services/torrents/providers/tpb";

import { searchTorrents } from "@/services/torrents/search";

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

describe("TV search categories (part 2)", () => {
  test("one failing category does not hide the other", async () => {
    respond = (url) => {
      if (categoryOf(url) === "205") throw new Error("category 205 is down");
      return jsonResponse([row({ info_hash: "2".repeat(40) })]);
    };
    const list = await fetchTpbTvTorrents(show);
    expect(list).toHaveLength(1);
    expect(list[0]?.hash).toBe("2".repeat(40));
  });

  test("the TV search path asks for both categories for every query", async () => {
    respond = () => jsonResponse([row()]);
    await searchTorrents(show);
    // Broad query plus one query for season 1, each in 205 and 208.
    expect(
      requested.every((url) => url.startsWith("https://apibay.org/")),
    ).toBe(true);
    const broad = requested.filter(
      (url) => new URL(url).searchParams.get("q") === "Carrossel",
    );
    const season = requested.filter(
      (url) => new URL(url).searchParams.get("q") === "Carrossel S01",
    );
    expect(broad.map(categoryOf).sort()).toEqual(["205", "208"]);
    expect(season.map(categoryOf).sort()).toEqual(["205", "208"]);
  });
});
