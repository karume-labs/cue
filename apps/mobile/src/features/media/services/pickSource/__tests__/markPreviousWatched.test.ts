import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { Movie, TvEpisode } from "@/types/movie";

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

const { useAppStore } = await import("@/features/shared/store/useAppStore");
const { markPreviousEpisodesWatched } = await import("../markPreviousWatched");

const show = {
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 45,
  genres: [],
} as unknown as Movie;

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

  test("does not load seasons or write history while tracking is off", async () => {
    cached[1] = [episode(1, 1)];
    const existing = { currentTime: 300, updatedAt: 123 };
    useAppStore.setState({
      watchHistory: { "tv:1396:s02e01": existing },
      settings: {
        ...useAppStore.getState().settings,
        watchHistoryEnabled: false,
      },
    });

    await markPreviousEpisodesWatched({
      movie: show,
      season: 2,
      episode: 2,
      currentSeasonEpisodes: [episode(2, 1), episode(2, 2)],
    });

    expect(fetchCalls).toEqual([]);
    expect(useAppStore.getState().watchHistory).toEqual({
      "tv:1396:s02e01": existing,
    });
  });

  test("skips a missing season and still marks the seasons it has", async () => {
    cached[1] = [episode(1, 1, 44)];
    const currentSeason = [episode(3, 1, 52), episode(3, 2, 52)];

    await markPreviousEpisodesWatched({
      movie: show,
      season: 3,
      episode: 2,
      currentSeasonEpisodes: currentSeason,
    });

    const history = useAppStore.getState().watchHistory;
    expect(fetchCalls).toEqual([2]);
    expect(Object.keys(history).sort()).toEqual([
      "tv:1396",
      "tv:1396:s01e01",
      "tv:1396:s03e01",
    ]);
    expect(history["tv:1396:s01e01"]?.watched).toBe(true);
    expect(history["tv:1396:s03e01"]?.watched).toBe(true);
    expect(history["tv:1396:s03e02"]).toBeUndefined();
  });

  test("does not write history when no season data is available", async () => {
    await markPreviousEpisodesWatched({
      movie: show,
      season: 2,
      episode: 2,
    });

    expect(fetchCalls).toEqual([1, 2]);
    expect(useAppStore.getState().watchHistory).toEqual({});
  });
});
