import { describe, expect, test } from "bun:test";
import {
  buildHistoryGroups,
  buildHistoryItems,
  DEFAULT_HISTORY_FILTERS,
  filterAndSortHistoryGroups,
  type HistoryFilters,
} from "@/features/history/history";
import { makeMovie } from "@/lib/test-fixtures";

const scary = makeMovie({
  id: "movie:11",
  mediaType: "movie",
  tmdbId: 11,
  title: "The Thing",
  genres: ["Horror"],
});
const comedy = makeMovie({
  id: "movie:12",
  mediaType: "movie",
  tmdbId: 12,
  title: "The Office",
  genres: ["Comedy"],
});

const items = buildHistoryItems({
  "movie:11": { currentTime: 120, movie: scary, updatedAt: 2000 },
  "movie:12": {
    currentTime: 90,
    watched: true,
    movie: comedy,
    updatedAt: 1000,
  },
});
const groups = buildHistoryGroups(items);

describe("history semantic query", () => {
  test("semantic ids add a group that the words do not match", () => {
    const keywordOnly = filterAndSortHistoryGroups(
      groups,
      DEFAULT_HISTORY_FILTERS,
      "funny workplace",
    );
    expect(keywordOnly.length).toBe(0);

    const withSemantic = filterAndSortHistoryGroups(
      groups,
      DEFAULT_HISTORY_FILTERS,
      "funny workplace",
      new Set([comedy.id]),
    );
    expect(withSemantic.map((group) => group.title)).toEqual(["The Office"]);
  });

  test("semantic matches still follow the active filters", () => {
    const watchedFilters: HistoryFilters = {
      ...DEFAULT_HISTORY_FILTERS,
      status: "watched",
    };
    const rows = filterAndSortHistoryGroups(
      groups,
      watchedFilters,
      "funny workplace",
      new Set([scary.id]),
    );
    expect(rows.length).toBe(0);
  });
});
