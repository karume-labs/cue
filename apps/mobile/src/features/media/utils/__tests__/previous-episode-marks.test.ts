import { describe, expect, test } from "bun:test";
import { buildPreviousEpisodeMarks } from "@/features/media/utils/previous-episode-marks";
import { makeMovie } from "@/lib/test-fixtures";
import type { TvEpisode } from "@/types/movie";

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 45,
  genres: [],
});

const episode = (
  seasonNumber: number,
  episodeNumber: number,
  runtime = 0,
): TvEpisode => ({
  id: seasonNumber * 100 + episodeNumber,
  name: `Episode ${episodeNumber}`,
  episodeNumber,
  seasonNumber,
  airDate: "",
  overview: "",
  rating: 0,
  runtime,
  stillUrl: "",
});

describe("buildPreviousEpisodeMarks", () => {
  test("starting mid-season marks every earlier season and earlier episode only", () => {
    const marks = buildPreviousEpisodeMarks({
      mediaId: "tv:1396",
      movie: show,
      season: 2,
      episode: 2,
      seasons: [
        { season: 1, episodes: [episode(1, 1, 47), episode(1, 2)] },
        {
          season: 2,
          episodes: [episode(2, 1, 48), episode(2, 2, 50), episode(2, 3, 50)],
        },
        { season: 3, episodes: [episode(3, 1, 50)] },
      ],
    });

    expect(marks).toEqual([
      { key: "tv:1396:s01e01", durationSeconds: 47 * 60 },
      // A missing episode runtime falls back to the show runtime.
      { key: "tv:1396:s01e02", durationSeconds: 45 * 60 },
      { key: "tv:1396:s02e01", durationSeconds: 48 * 60 },
    ]);
  });

  test("starting the first episode marks nothing", () => {
    const marks = buildPreviousEpisodeMarks({
      mediaId: "tv:1396",
      movie: show,
      season: 1,
      episode: 1,
      seasons: [{ season: 1, episodes: [episode(1, 1), episode(1, 2)] }],
    });

    expect(marks).toEqual([]);
  });

  test("a missing season is skipped while other seasons still mark", () => {
    const marks = buildPreviousEpisodeMarks({
      mediaId: "tv:1396",
      movie: show,
      season: 3,
      episode: 2,
      seasons: [
        { season: 1, episodes: [episode(1, 1, 46)] },
        { season: 3, episodes: [episode(3, 1, 52), episode(3, 2, 52)] },
      ],
    });

    expect(marks).toEqual([
      { key: "tv:1396:s01e01", durationSeconds: 46 * 60 },
      { key: "tv:1396:s03e01", durationSeconds: 52 * 60 },
    ]);
  });
});
