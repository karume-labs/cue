import { describe, expect, test } from "bun:test";
import { buildSearchDocument } from "@/features/search/search-documents";
import {
  DEFAULT_SEARCH_FILTERS,
  type SearchFilters,
} from "@/features/search/search-filters";
import { rankSearchDocuments } from "@/features/search/search-results";
import { scoreSearchDocument } from "@/features/search/search-scoring";
import { makeMovie } from "@/lib/test-fixtures";
import type { CachedEpisode } from "@/services/tmdb/cached-episodes";

const episode = (name: string, overview = ""): CachedEpisode => ({
  season: 1,
  episode: 1,
  name,
  overview,
});

const docs = [
  buildSearchDocument(makeMovie({ id: "movie:1", title: "Portal" })),
  buildSearchDocument(makeMovie({ id: "movie:2", title: "Portal to Nowhere" })),
  buildSearchDocument(
    makeMovie({ id: "movie:3", title: "Unrelated" }),
    [],
    ["portal"],
  ),
  buildSearchDocument(
    makeMovie({ id: "movie:4", title: "Episode Title Show", mediaType: "tv" }),
    [episode("Portal")],
  ),
  buildSearchDocument(
    makeMovie({ id: "movie:5", title: "Episode Story Show", mediaType: "tv" }),
    [episode("Pilot", "A portal opens.")],
  ),
  buildSearchDocument(
    makeMovie({
      id: "movie:6",
      title: "Description Show",
      summary: "A portal opens.",
    }),
  ),
  buildSearchDocument(makeMovie({ id: "movie:7", title: "Portalish" })),
  buildSearchDocument(makeMovie({ id: "movie:8", title: "Nothing" })),
];

const rank = (
  query: string,
  filters: SearchFilters = DEFAULT_SEARCH_FILTERS,
  semanticIds: string[] = [],
) =>
  rankSearchDocuments(docs, query, filters, semanticIds).map(
    (movie) => movie.title,
  );

describe("scoreSearchDocument", () => {
  test("exact and exact-word matches rank above partial and semantic ones", () => {
    expect(rank("portal", DEFAULT_SEARCH_FILTERS, ["movie:8"])).toEqual([
      "Portal",
      "Portal to Nowhere",
      "Unrelated",
      "Episode Title Show",
      "Episode Story Show",
      "Description Show",
      "Portalish",
      "Nothing",
    ]);
  });

  test("a show keyword is found when the title does not match", () => {
    expect(scoreSearchDocument(docs[2], "portal", "keywords")).toBeGreaterThan(
      0,
    );
    expect(scoreSearchDocument(docs[2], "portal", "title")).toBe(0);
    expect(scoreSearchDocument(docs[2], "portal", "episodes")).toBe(0);
  });

  test("episode titles and episode stories have their own scope", () => {
    expect(scoreSearchDocument(docs[3], "portal", "episodes")).toBeGreaterThan(
      0,
    );
    expect(scoreSearchDocument(docs[3], "portal", "title")).toBe(0);
    expect(scoreSearchDocument(docs[4], "portal", "episodes")).toBeGreaterThan(
      0,
    );
    expect(scoreSearchDocument(docs[4], "portal", "description")).toBe(0);
  });

  test("show descriptions have their own scope", () => {
    expect(
      scoreSearchDocument(docs[5], "portal", "description"),
    ).toBeGreaterThan(0);
    expect(scoreSearchDocument(docs[5], "portal", "episodes")).toBe(0);
  });

  test("scope limits the returned results", () => {
    expect(
      rank("portal", { ...DEFAULT_SEARCH_FILTERS, scope: "keywords" }),
    ).toEqual(["Unrelated"]);
    expect(
      rank("portal", { ...DEFAULT_SEARCH_FILTERS, scope: "episodes" }),
    ).toEqual(["Episode Title Show", "Episode Story Show"]);
    expect(
      rank("portal", { ...DEFAULT_SEARCH_FILTERS, scope: "description" }),
    ).toEqual(["Description Show"]);
  });

  test("a year in the query prefers the title from that year", () => {
    const dune = [
      buildSearchDocument(
        makeMovie({ id: "movie:1984", title: "Dune", year: 1984 }),
      ),
      buildSearchDocument(
        makeMovie({ id: "movie:2021", title: "Dune", year: 2021 }),
      ),
    ];
    expect(
      rankSearchDocuments(dune, "dune 2021", DEFAULT_SEARCH_FILTERS).map(
        (movie) => movie.year,
      ),
    ).toEqual([2021, 1984]);
  });
});
