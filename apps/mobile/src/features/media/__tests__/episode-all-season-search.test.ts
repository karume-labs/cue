import { describe, expect, test } from "bun:test";
import {
  episodeBadgeLabel,
  episodeIsWatched,
  episodeKeyOf,
  episodeProgressFor,
  episodeSeasonOf,
  processEpisodes,
} from "@/features/media/components/season-episode-helpers";
import type { WatchHistoryEntry } from "@/features/shared/store/types";
import { makeMovie } from "@/lib/test-fixtures";
import type { TvEpisode } from "@/types/movie";

const episode = (
  seasonNumber: number,
  episodeNumber: number,
  name: string,
  airDate = "2024-01-01",
): TvEpisode => ({
  id: seasonNumber * 100 + episodeNumber,
  name,
  episodeNumber,
  seasonNumber,
  airDate,
  overview: "",
  rating: 0,
  runtime: 30,
  stillUrl: "",
});

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 30,
});
const mediaId = "tv:1396";
const episodes = [
  episode(2, 2, "Finale"),
  episode(1, 1, "Pilot"),
  episode(2, 1, "Return"),
];
const watchHistory: Record<string, WatchHistoryEntry> = {
  "tv:1396:s01e01": { currentTime: 30 * 60, watched: true },
  "tv:1396:s02e01": { currentTime: 15 * 60 },
};

describe("All-season episode search", () => {
  test("labels and keys rows with the episode's own season", () => {
    const row = episode(2, 3, "Third");
    expect(episodeSeasonOf(row)).toBe(2);
    expect(episodeKeyOf(row, 1)).toBe("2:3");
    expect(episodeBadgeLabel(row, 1)).toBe("S2E3");
  });

  test("combines seasons in season then episode order", () => {
    const rows = processEpisodes({
      episodes,
      searchQuery: "",
      status: "all",
      sortBy: "episode",
      mediaId,
      season: 2,
      movie: show,
      watchHistory,
    });
    expect(rows.map(episodeBadgeLabel)).toEqual(["S1E1", "S2E1", "S2E2"]);
  });

  test("filters search matches across all seasons", () => {
    const rows = processEpisodes({
      episodes,
      searchQuery: "return",
      status: "all",
      sortBy: "episode",
      mediaId,
      season: 2,
      movie: show,
      watchHistory,
    });
    expect(rows.map(episodeBadgeLabel)).toEqual(["S2E1"]);
  });

  test("reads watched state and progress from each episode's season", () => {
    const context = {
      mediaId,
      season: 2,
      movie: show,
      watchHistory,
    };
    const s1e1 = episodes[1];
    const s2e1 = episodes[2];
    const s2e2 = episodes[0];
    expect(episodeIsWatched(s1e1, context)).toBe(true);
    expect(episodeIsWatched(s2e1, context)).toBe(false);
    expect(episodeIsWatched(s2e2, context)).toBe(false);
    expect(episodeProgressFor(s2e1, context)).toBe(50);
  });

  test("filters watched status by each episode's own season", () => {
    const rows = processEpisodes({
      episodes,
      searchQuery: "",
      status: "watched",
      sortBy: "episode",
      mediaId,
      season: 2,
      movie: show,
      watchHistory,
    });
    expect(rows.map(episodeBadgeLabel)).toEqual(["S1E1"]);
  });
});
