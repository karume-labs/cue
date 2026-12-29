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

describe("markPreviousEpisodesWatched (part 3)", () => {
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
});
