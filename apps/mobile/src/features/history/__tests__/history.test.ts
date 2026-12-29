import { describe, expect, test } from "bun:test";
import {
  buildHistoryDisplayRows,
  buildHistoryGroups,
  buildHistoryItems,
} from "@/features/history/history";
import { makeMovie } from "@/lib/test-fixtures";

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 45,
  genres: ["Drama"],
});

describe("history display for marked episodes", () => {
  test("auto-marked episodes use the show movie and keep the target in progress", () => {
    const items = buildHistoryItems({
      "tv:1396": { currentTime: 0, movie: show },
      "tv:1396:s01e01": { currentTime: 2700, watched: true, updatedAt: 0 },
      "tv:1396:s01e02": { currentTime: 2700, watched: true, updatedAt: 0 },
      "tv:1396:s02e01": { currentTime: 2700, watched: true, updatedAt: 0 },
      "tv:1396:s02e02": { currentTime: 420, updatedAt: 5000 },
    });

    expect(items.map((item) => item.key)).toEqual([
      "tv:1396:s01e01",
      "tv:1396:s01e02",
      "tv:1396:s02e01",
      "tv:1396:s02e02",
    ]);
    expect(items.map((item) => item.movie)).toEqual([show, show, show, show]);
    expect(items.map((item) => item.episode?.label)).toEqual([
      "S01E01",
      "S01E02",
      "S02E01",
      "S02E02",
    ]);
    expect(items.map((item) => item.watched)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(items[3]?.currentTime).toBe(420);
    expect(items[3]?.durationSeconds).toBe(45 * 60);

    const groups = buildHistoryGroups(items);
    expect(groups.length).toBe(1);
    const group = groups[0];
    expect(group?.kind).toBe("show");
    expect(group?.items.length).toBe(4);
    expect(group?.watchedCount).toBe(3);
    expect(group?.inProgressCount).toBe(1);
    expect(group?.resumeItem?.key).toBe("tv:1396:s02e02");
    expect(group?.updatedAt).toBe(5000);

    const episodeRows = buildHistoryDisplayRows(groups, "episode", {});
    expect(episodeRows.map((row) => row.type)).toEqual([
      "header",
      "item",
      "item",
      "item",
      "item",
    ]);
    expect(
      episodeRows.flatMap((row) =>
        row.type === "item" ? [row.item.episode?.label] : [],
      ),
    ).toEqual(["S01E01", "S01E02", "S02E01", "S02E02"]);

    const seasonRows = buildHistoryDisplayRows(groups, "season", {});
    expect(seasonRows.map((row) => row.type)).toEqual([
      "header",
      "season",
      "season",
    ]);
    const seasons = seasonRows.flatMap((row) =>
      row.type === "season" ? [row.season] : [],
    );
    expect(seasons.map((season) => season.season)).toEqual([1, 2]);
    expect(seasons.map((season) => season.watchedCount)).toEqual([2, 1]);
  });

  test("episode entries resolve from fallback movies when the show slot is missing", () => {
    const items = buildHistoryItems(
      {
        "tv:1396:s01e01": { currentTime: 2700, watched: true },
      },
      { "tv:1396": show },
    );

    expect(items.length).toBe(1);
    expect(items[0]?.movie).toBe(show);
    expect(items[0]?.episode?.label).toBe("S01E01");
    expect(items[0]?.watched).toBe(true);
  });
});
