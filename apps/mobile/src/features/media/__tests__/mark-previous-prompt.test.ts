import { beforeEach, describe, expect, mock, test } from "bun:test";
import { makeMovie } from "@/lib/test-fixtures";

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

const marks: Array<{ season: number; episode: number }> = [];
mock.module(
  "@/features/media/services/pick-source/mark-previous-watched",
  () => ({
    markPreviousEpisodesWatched: async (request: {
      season: number;
      episode: number;
    }) => {
      marks.push({ season: request.season, episode: request.episode });
    },
  }),
);

const { useAppStore } = await import("@/features/shared/store/use-app-store");
const { requestEpisodePlay, useMarkPromptStore } = await import(
  "@/features/media/mark-previous-prompt"
);

const show = makeMovie({
  id: "tv:1396",
  mediaType: "tv",
  tmdbId: 1396,
  title: "Breaking Bad",
});

const setMode = (markPreviousEpisodes: "ask" | "always" | "never") => {
  useAppStore.setState({
    settings: {
      ...useAppStore.getState().settings,
      markPreviousEpisodes,
      watchHistoryEnabled: true,
    },
  });
};

describe("Earlier episodes prompt", () => {
  beforeEach(() => {
    marks.length = 0;
    useMarkPromptStore.setState({ pending: null, editingSettings: false });
  });

  test("Always marks earlier episodes and skips the sheet", async () => {
    setMode("always");
    let opened = 0;
    requestEpisodePlay({
      movie: show,
      season: 2,
      episode: 3,
      onProceed: () => {
        opened += 1;
      },
    });
    expect(useMarkPromptStore.getState().pending).toBeNull();
    expect(opened).toBe(1);
    await Promise.resolve();
    expect(marks).toEqual([{ season: 2, episode: 3 }]);
  });

  test("Never opens the player at once and does not mark", async () => {
    setMode("never");
    let opened = 0;
    requestEpisodePlay({
      movie: show,
      season: 2,
      episode: 3,
      onProceed: () => {
        opened += 1;
      },
    });
    expect(useMarkPromptStore.getState().pending).toBeNull();
    expect(opened).toBe(1);
    await Promise.resolve();
    expect(marks).toEqual([]);
  });

  test("Ask waits for the sheet and then opens the player", async () => {
    setMode("ask");
    let opened = 0;
    requestEpisodePlay({
      movie: show,
      season: 2,
      episode: 3,
      onProceed: () => {
        opened += 1;
      },
    });
    expect(useMarkPromptStore.getState().pending).not.toBeNull();
    expect(opened).toBe(0);
    useMarkPromptStore.getState().resolve(true);
    expect(useMarkPromptStore.getState().pending).toBeNull();
    expect(opened).toBe(1);
    await Promise.resolve();
    expect(marks).toEqual([{ season: 2, episode: 3 }]);
  });

  test("Keeps the prompt pending while the user changes the setting", () => {
    setMode("ask");
    requestEpisodePlay({
      movie: show,
      season: 2,
      episode: 3,
      onProceed: () => {},
    });
    useMarkPromptStore.getState().editSettings();
    expect(useMarkPromptStore.getState().editingSettings).toBe(true);
    expect(useMarkPromptStore.getState().pending).not.toBeNull();
    useMarkPromptStore.getState().resumeAfterSettings();
    expect(useMarkPromptStore.getState().editingSettings).toBe(false);
    expect(useMarkPromptStore.getState().pending).not.toBeNull();
  });

  test("Back closes the prompt without opening the player", () => {
    setMode("ask");
    let opened = 0;
    requestEpisodePlay({
      movie: show,
      season: 2,
      episode: 3,
      onProceed: () => {
        opened += 1;
      },
    });
    useMarkPromptStore.getState().cancel();
    expect(useMarkPromptStore.getState().pending).toBeNull();
    expect(opened).toBe(0);
  });
});
