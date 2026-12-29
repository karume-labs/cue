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

describe("markPreviousEpisodesWatched", () => {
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

  test("starting mid-season marks earlier seasons and earlier episodes", async () => {
    cached[1] = [episode(1, 1, 47), episode(1, 2, 45)];
    fetched[2] = [episode(2, 1, 48), episode(2, 2, 46)];
    const currentSeason = [
      episode(3, 1, 50),
      episode(3, 2, 50),
      episode(3, 3, 50),
    ];

    await markPreviousEpisodesWatched({
      movie: show,
      season: 3,
      episode: 2,
      currentSeasonEpisodes: currentSeason,
    });

    const history = useAppStore.getState().watchHistory;
    expect(Object.keys(history).sort()).toEqual([
      "tv:1396",
      "tv:1396:s01e01",
      "tv:1396:s01e02",
      "tv:1396:s02e01",
      "tv:1396:s02e02",
      "tv:1396:s03e01",
    ]);
    expect(fetchCalls).toEqual([2]);
    expect(history["tv:1396:s01e01"]?.currentTime).toBe(47 * 60);
    expect(history["tv:1396:s02e02"]?.currentTime).toBe(46 * 60);
    expect(history["tv:1396:s03e01"]?.currentTime).toBe(50 * 60);
    expect(history["tv:1396:s03e01"]?.watched).toBe(true);
    expect(history["tv:1396:s03e01"]?.movie).toBeUndefined();
    expect(history["tv:1396"]?.movie).toBe(show);
    expect(history["tv:1396:s03e02"]).toBeUndefined();
    expect(history["tv:1396:s03e03"]).toBeUndefined();
  });
});
