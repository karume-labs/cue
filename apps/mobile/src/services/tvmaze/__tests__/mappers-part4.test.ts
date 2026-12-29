import { describe, expect, test } from "bun:test";

import { mergeSeasonEpisodes } from "@/services/tvmaze/mappers";

import type { TvEpisode } from "@/types/movie";

const tmdbEpisode = (
  id: number,
  number: number,
  airDate: string,
  name = `Episode ${number}`,
): TvEpisode => ({
  id,
  name,
  episodeNumber: number,
  seasonNumber: 1,
  airDate,
  overview: "",
  rating: 7,
  runtime: 45,
  stillUrl: "",
});

const fallbackEpisode = (number: number, airDate: string): TvEpisode => ({
  id: -number,
  name: `Ep. #${number}`,
  episodeNumber: number,
  seasonNumber: 1,
  airDate,
  overview: "",
  rating: 0,
  runtime: 30,
  stillUrl: "",
});

describe("episode merge", () => {
  test("TVmaze fills the gap after TMDB's episodes", () => {
    const merged = mergeSeasonEpisodes(
      [tmdbEpisode(101, 1, "1963-04-01"), tmdbEpisode(102, 2, "1963-04-02")],
      [
        fallbackEpisode(1, "1963-04-01"),
        fallbackEpisode(2, "1963-04-02"),
        fallbackEpisode(65, "1963-06-27"),
        fallbackEpisode(66, "1963-06-28"),
      ],
    );
    expect(merged.map((episode) => episode.episodeNumber)).toEqual([
      1, 2, 65, 66,
    ]);
    expect(merged[0].id).toBe(101);
    expect(merged[3].id).toBe(-66);
    expect(merged.every((episode) => episode.seasonNumber === 1)).toBe(true);
  });

  test("an episode with the same air date is not added twice", () => {
    const merged = mergeSeasonEpisodes(
      [tmdbEpisode(101, 1, "1963-04-01")],
      [
        fallbackEpisode(1, "1963-04-01"),
        fallbackEpisode(7, "1963-04-01"),
        fallbackEpisode(65, "1963-06-27"),
      ],
    );
    expect(merged.map((episode) => episode.episodeNumber)).toEqual([1, 65]);
  });

  test("no fallback episodes leaves the TMDB list as it was", () => {
    const tmdb = [tmdbEpisode(101, 1, "1963-04-01")];
    expect(mergeSeasonEpisodes(tmdb, [])).toBe(tmdb);
    expect(mergeSeasonEpisodes(tmdb, [fallbackEpisode(1, "1963-04-01")])).toBe(
      tmdb,
    );
  });
});
