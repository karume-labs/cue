import { beforeEach, describe, expect, mock, test } from "bun:test";
import { buildContinueWatching } from "@/features/discover/continue-watching";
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

const movie = makeMovie({
  id: "movie:603",
  mediaType: "movie",
  tmdbId: 603,
  title: "The Matrix",
  runtime: 100,
  genres: [],
});

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
  runtime: 45,
  genres: [],
});

const continueWatchingFromStore = () => {
  const state = useAppStore.getState();
  return buildContinueWatching({
    watchHistory: state.watchHistory,
    hiddenContinueWatching: state.hiddenContinueWatching,
    downloads: state.downloads,
    isOfflineMode: state.settings.isOfflineMode,
  });
};

describe("Continue Watching", () => {
  beforeEach(() => {
    useAppStore.setState({
      watchHistory: {},
      hiddenContinueWatching: [],
      settings: {
        ...useAppStore.getState().settings,
        watchHistoryEnabled: true,
      },
    });
  });

  test("shows a movie after a small amount of early progress", () => {
    // 180 seconds of a 100-minute film is 3 percent watched.
    const early = buildContinueWatching({
      watchHistory: {
        "movie:603": { currentTime: 180, movie, updatedAt: 100 },
      },
    });
    expect(early.movies.map((item) => item.id)).toEqual(["movie:603"]);

    // The row starts above 1 percent, so exactly 1 percent stays hidden.
    const atCutIn = buildContinueWatching({
      watchHistory: {
        "movie:603": { currentTime: 60, movie, updatedAt: 100 },
      },
    });
    expect(atCutIn.movies).toEqual([]);
  });

  test("a finished show episode falls back to the next episode", () => {
    const result = buildContinueWatching({
      watchHistory: {
        // Show-level mirror holds the movie copy for entries without one.
        "tv:1396": { currentTime: 2700, movie: show, updatedAt: 100 },
        // The last episode ran to its natural end and has no movie copy.
        "tv:1396:s01e04": { currentTime: 2700, updatedAt: 500 },
      },
    });

    expect(result.movies.map((item) => item.id)).toEqual(["tv:1396"]);
    expect(result.resumeTargets["tv:1396"]).toEqual({
      season: 1,
      episode: 5,
    });
  });

  test("keeps a removed title hidden until it is played again", () => {
    useAppStore.setState({
      watchHistory: {
        "tv:1396:s01e02": { currentTime: 600, movie: show, updatedAt: 100 },
      },
    });
    expect(continueWatchingFromStore().movies.map((item) => item.id)).toEqual([
      "tv:1396",
    ]);

    useAppStore.getState().hideFromContinueWatching(show.id);
    expect(continueWatchingFromStore().movies).toEqual([]);

    // Progress below the near-zero guard and play on another title do not
    // bring it back.
    useAppStore.getState().updateWatchHistory("tv:1396:s01e02", 0, show);
    useAppStore.getState().updateWatchHistory("movie:603", 600, movie);
    expect(
      continueWatchingFromStore().movies.map((item) => item.id),
    ).not.toContain("tv:1396");
    expect(useAppStore.getState().hiddenContinueWatching).toContain("tv:1396");

    // Playing the show again clears the hidden mark.
    useAppStore.getState().updateWatchHistory("tv:1396:s01e02", 900, show);
    expect(useAppStore.getState().hiddenContinueWatching).toEqual([]);
    expect(continueWatchingFromStore().movies.map((item) => item.id)).toContain(
      "tv:1396",
    );
    expect(continueWatchingFromStore().resumeTargets["tv:1396"]).toEqual({
      season: 1,
      episode: 2,
    });
  });
});
