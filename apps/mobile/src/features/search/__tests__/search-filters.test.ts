import { describe, expect, test } from "bun:test";
import { buildSearchDocument } from "@/features/search/search-documents";
import {
  activeSearchFilterCount,
  DEFAULT_SEARCH_FILTERS,
  type SearchFilters,
} from "@/features/search/search-filters";
import { rankSearchDocuments } from "@/features/search/search-results";
import { makeMovie } from "@/lib/test-fixtures";

const filtered = [
  buildSearchDocument(
    makeMovie({
      id: "movie:a",
      title: "Portal Alpha",
      year: 2020,
      rating: 7,
      language: "en",
      genres: ["Action"],
    }),
  ),
  buildSearchDocument(
    makeMovie({
      id: "tv:b",
      title: "Portal Beta",
      mediaType: "tv",
      year: 2024,
      rating: 9,
      language: "ja",
      genres: ["Sci-Fi & Fantasy"],
    }),
  ),
  buildSearchDocument(
    makeMovie({
      id: "movie:c",
      title: "Portal Gamma",
      year: 2022,
      rating: 8,
      language: "en",
      genres: ["Drama"],
    }),
  ),
];

const titles = (filters: Partial<SearchFilters>): string[] =>
  rankSearchDocuments(filtered, "portal", {
    ...DEFAULT_SEARCH_FILTERS,
    ...filters,
  }).map((movie) => movie.title);

describe("search filters and sorting", () => {
  test("sorts by relevance, rating, year and title", () => {
    expect(titles({ sort: "rating" })).toEqual([
      "Portal Beta",
      "Portal Gamma",
      "Portal Alpha",
    ]);
    expect(titles({ sort: "newest" })).toEqual([
      "Portal Beta",
      "Portal Gamma",
      "Portal Alpha",
    ]);
    expect(titles({ sort: "oldest" })).toEqual([
      "Portal Alpha",
      "Portal Gamma",
      "Portal Beta",
    ]);
    expect(titles({ sort: "title" })).toEqual([
      "Portal Alpha",
      "Portal Beta",
      "Portal Gamma",
    ]);
  });

  test("filters by type, genre, year, rating and language", () => {
    expect(titles({ mediaType: "tv" })).toEqual(["Portal Beta"]);
    expect(titles({ genres: ["Science Fiction"] })).toEqual(["Portal Beta"]);
    expect(titles({ yearFrom: 2021, yearTo: 2023 })).toEqual(["Portal Gamma"]);
    expect(titles({ minRating: 8 })).toEqual(["Portal Beta", "Portal Gamma"]);
    expect(titles({ language: "ja" })).toEqual(["Portal Beta"]);
  });

  test("counts the active filters for the button badge", () => {
    expect(activeSearchFilterCount(DEFAULT_SEARCH_FILTERS)).toBe(0);
    expect(
      activeSearchFilterCount({
        ...DEFAULT_SEARCH_FILTERS,
        scope: "keywords",
        yearFrom: 2020,
        genres: ["Action", "Drama"],
        sort: "rating",
      }),
    ).toBe(5);
  });
});
