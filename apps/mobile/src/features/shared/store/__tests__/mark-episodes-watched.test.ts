import { beforeEach, describe, expect, mock, test } from "bun:test";
import { makeMovie } from "@/lib/test-fixtures";

// Keep the persisted store in memory, so the tests touch no native storage.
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

const { useAppStore } = await import("@/features/shared/store/use-app-store");

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 45,
  genres: [],
});

const resetStore = () => {
  useAppStore.setState({
    watchHistory: {},
    settings: {
      ...useAppStore.getState().settings,
      watchHistoryEnabled: true,
    },
  });
};

describe("markEpisodesWatched", () => {
  beforeEach(resetStore);

  test("marks each entry watched and keeps one movie copy on the show slot", () => {
    useAppStore.getState().markEpisodesWatched("tv:1396", show, [
      { key: "tv:1396:s01e01", durationSeconds: 2700 },
      { key: "tv:1396:s01e02", durationSeconds: 2820 },
    ]);

    const history = useAppStore.getState().watchHistory;
    expect(Object.keys(history).sort()).toEqual([
      "tv:1396",
      "tv:1396:s01e01",
      "tv:1396:s01e02",
    ]);
    expect(history["tv:1396:s01e01"]?.watched).toBe(true);
    expect(history["tv:1396:s01e01"]?.currentTime).toBe(2700);
    expect(history["tv:1396:s01e01"]?.updatedAt).toBe(0);
    expect(history["tv:1396:s01e01"]?.movie).toBeUndefined();
    expect(history["tv:1396:s01e02"]?.watched).toBe(true);
    expect(history["tv:1396:s01e02"]?.currentTime).toBe(2820);
    expect(history["tv:1396:s01e02"]?.movie).toBeUndefined();
    expect(history["tv:1396"]).toEqual({
      currentTime: 0,
      movie: show,
    });
  });

  test("preserves existing progress, movie, date and already watched entries", () => {
    useAppStore.setState({
      watchHistory: {
        "tv:1396": { currentTime: 500, movie: show, updatedAt: 100 },
        "tv:1396:s01e01": {
          currentTime: 4000,
          watched: true,
          updatedAt: 222,
        },
        "tv:1396:s01e02": {
          currentTime: 3000,
          movie: show,
          updatedAt: 111,
        },
      },
    });

    useAppStore.getState().markEpisodesWatched("tv:1396", show, [
      { key: "tv:1396:s01e01", durationSeconds: 2700 },
      { key: "tv:1396:s01e02", durationSeconds: 2700 },
      { key: "tv:1396:s02e01", durationSeconds: 2700 },
    ]);

    const history = useAppStore.getState().watchHistory;
    expect(history["tv:1396:s01e01"]).toEqual({
      currentTime: 4000,
      watched: true,
      updatedAt: 222,
    });
    expect(history["tv:1396:s01e02"]?.watched).toBe(true);
    expect(history["tv:1396:s01e02"]?.currentTime).toBe(3000);
    expect(history["tv:1396:s01e02"]?.updatedAt).toBe(111);
    expect(history["tv:1396:s01e02"]?.movie).toBe(show);
    expect(history["tv:1396"]).toEqual({
      currentTime: 500,
      movie: show,
      updatedAt: 100,
    });
    expect(history["tv:1396:s02e01"]?.watched).toBe(true);
    expect(history["tv:1396:s02e01"]?.movie).toBeUndefined();
  });

  test("does nothing while history tracking is off", () => {
    const existing = {
      currentTime: 120,
      watched: false,
      updatedAt: 5,
    };
    useAppStore.setState({
      watchHistory: { "tv:1396:s01e01": existing },
      settings: {
        ...useAppStore.getState().settings,
        watchHistoryEnabled: false,
      },
    });

    useAppStore
      .getState()
      .markEpisodesWatched("tv:1396", show, [
        { key: "tv:1396:s01e02", durationSeconds: 2700 },
      ]);

    const history = useAppStore.getState().watchHistory;
    expect(history).toEqual({ "tv:1396:s01e01": existing });
  });
});
