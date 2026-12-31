import { test } from "bun:test";
import { settingsKeywordRank } from "@/features/settings/search/settings-search";
import { SETTINGS_SEARCH_DOCS } from "@/features/settings/search/settings-search-docs";

const firstId = (query: string): string | undefined =>
  settingsKeywordRank(SETTINGS_SEARCH_DOCS, query)[0]?.id;

test("every searchable setting has a unique id and a title", () => {
  const ids = SETTINGS_SEARCH_DOCS.map((doc) => doc.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const doc of SETTINGS_SEARCH_DOCS) {
    expect(doc.title.length).toBeGreaterThan(0);
  }
});

test("dark mode finds Theme first", () => {
  expect(firstId("dark mode")).toBe("theme");
});

test("filler words do not hide a clear setting", () => {
  expect(firstId("how do I change the theme")).toBe("theme");
});

test("keywords find subtitle text size", () => {
  expect(firstId("make subtitles bigger")).toBe("subtitles");
  expect(firstId("clear cache")).toBe("storage");
});

test("a query that matches nothing returns no settings", () => {
  expect(settingsKeywordRank(SETTINGS_SEARCH_DOCS, "zzzz qqqq")).toEqual([]);
});
