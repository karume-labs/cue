import { beforeEach, describe, expect, mock, test } from "bun:test";

import { makeMovie } from "@/lib/test-fixtures";

import type { TvEpisode } from "@/types/movie";

const saved = new Map<string, string>();

mock.module("react-native-mmkv", () => ({
  createMMKV: () => ({
    set: (key: string, value: string) => {
      saved.set(key, value);
    },
    getString: (key: string) => saved.get(key),
    remove: (key: string) => {
      saved.delete(key);
    },
  }),
}));

let cached: Record<number, TvEpisode[]> = {};

let fetched: Record<number, TvEpisode[]> = {};

let fetchCalls: number[] = [];

mock.module("@/services/tmdb/endpoints", () => ({
  readCachedSeasonEpisodes: (_tmdbId: number, seasonNumber: number) =>
    cached[seasonNumber],
  fetchSeasonEpisodes: async (_tmdbId: number, seasonNumber: number) => {
    fetchCalls.push(seasonNumber);
    const episodes = fetched[seasonNumber];
    if (!episodes) throw new Error(`No season ${seasonNumber}`);
    return episodes;
  },
}));

const { useAppStore } = await import("@/features/shared/store/use-app-store");

const { markPreviousEpisodesWatched } = await import(
  "@/features/media/services/pick-source/mark-previous-watched"
);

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
  runtime = 45,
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

describe("markPreviousEpisodesWatched (part 2)", () => {
  beforeEach(() => {
    cached = {};
    fetched = {};
    fetchCalls = [];
    useAppStore.setState({
      watchHistory: {},
      settings: {
        ...useAppStore.getState().settings,
        watchHistoryEnabled: true,
      },
    });
  });

  test("preserves existing progress on the episode being started", async () => {
    cached[1] = [episode(1, 1), episode(1, 2)];
    const currentSeason = [episode(2, 1), episode(2, 2)];
    const targetEntry = {
      currentTime: 420,
      updatedAt: 9876,
      movie: show,
    };
    useAppStore.setState({
      watchHistory: { "tv:1396:s02e02": targetEntry },
    });

    await markPreviousEpisodesWatched({
      movie: show,
      season: 2,
      episode: 2,
      currentSeasonEpisodes: currentSeason,
    });

    const history = useAppStore.getState().watchHistory;
    expect(history["tv:1396:s02e02"]).toEqual(targetEntry);
    expect(history["tv:1396:s01e01"]?.watched).toBe(true);
    expect(history["tv:1396:s01e02"]?.watched).toBe(true);
    expect(history["tv:1396:s02e01"]?.watched).toBe(true);
    expect(fetchCalls).toEqual([]);
  });
});
