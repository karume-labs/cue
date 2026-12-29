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

describe("markPreviousEpisodesWatched (part 4)", () => {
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
