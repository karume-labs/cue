import {
  createJSONStorage,
  type PersistOptions,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";
import {
  type AppSettings,
  type AppState,
  DEFAULT_SUBTITLE_PREFS,
  type WatchHistoryEntry,
} from "@/features/shared/store/types";
import { APP_STORAGE_NAME } from "@/lib/constants";
import { isThemeMode } from "@/lib/theme-mode";

const isValidHistoryViewMode = (
  value: unknown,
): value is AppSettings["historyViewMode"] =>
  value === "show" ||
  value === "season" ||
  value === "episode" ||
  value === "franchise";

const zustandStorage: StateStorage = {
  setItem: (name, value) => {
    return storage.set(name, value);
  },
  getItem: (name) => {
    const value = storage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return storage.remove(name);
  },
};

export const appStorePersistOptions: PersistOptions<AppState> = {
  name: APP_STORAGE_NAME,
  storage: createJSONStorage(() => zustandStorage),
  version: 18,
  migrate: (persistedState, version) => {
    const state = {
      ...((persistedState ?? {}) as Partial<AppState> & {
        recentSearches?: unknown;
      }),
    };
    delete state.recentSearches;
    const prefs = {
      ...DEFAULT_SUBTITLE_PREFS,
      ...(state.settings?.subtitlePrefs ?? {}),
    };
    // v5 shrinks the default subtitle font to 12px, so upgrade users
    // to the new default regardless of what was persisted before.
    if (version < 5) {
      prefs.fontSize = DEFAULT_SUBTITLE_PREFS.fontSize;
    }
    const savedTheme = state.settings?.theme;
    const settings = {
      ...state.settings,
      // v18 adds Device as the default theme. Old dark was the default, so
      // old installs that still have it move to Device; light stays light.
      theme:
        version < 18 && savedTheme !== "light"
          ? "device"
          : isThemeMode(savedTheme)
            ? savedTheme
            : "device",
      subtitlePrefs: prefs,
      preferredQuality: state.settings?.preferredQuality ?? "720p",
      playerFit: state.settings?.playerFit ?? "fit",
      // "Cue picks" became "Cues"; keep the old saved level.
      creditsEnabled: state.settings?.creditsEnabled !== false,
      watchHistoryEnabled: state.settings?.watchHistoryEnabled !== false,
      historyViewMode: isValidHistoryViewMode(state.settings?.historyViewMode)
        ? state.settings.historyViewMode
        : "show",
      historyViewOverrides: Object.fromEntries(
        Object.entries(state.settings?.historyViewOverrides ?? {}).filter(
          ([, mode]) => isValidHistoryViewMode(mode),
        ),
      ),
      downloadMode:
        state.settings?.downloadMode === "oneAtATime" ? "oneAtATime" : "batch",
      starNudgeEnabled: state.settings?.starNudgeEnabled !== false,
      markPreviousEpisodes:
        state.settings?.markPreviousEpisodes === "always" ||
        state.settings?.markPreviousEpisodes === "never"
          ? state.settings.markPreviousEpisodes
          : "ask",
      helpersEnabled: state.settings?.helpersEnabled !== false,
      sourcePickMode:
        state.settings?.sourcePickMode === "manual" ? "manual" : "auto",
      cuesLevel:
        state.settings?.cuesLevel ??
        (
          state.settings as {
            curatedLevel?: AppState["settings"]["cuesLevel"];
          }
        )?.curatedLevel ??
        "standard",
    };
    const hiddenCues =
      state.hiddenCues ??
      (state as { hiddenPicks?: string[] }).hiddenPicks ??
      [];
    const hiddenContinueWatching = state.hiddenContinueWatching ?? [];
    if (version >= 1) {
      return {
        ...state,
        settings,
        hiddenCues,
        hiddenContinueWatching,
        lastCuesResetAt: state.lastCuesResetAt ?? 0,
        playlists: state.playlists ?? [],
        releaseReminders: state.releaseReminders ?? {},
        repoStarred: state.repoStarred ?? false,
        likedShows: state.likedShows ?? [],
        searchHistory: state.searchHistory ?? [],
      } as AppState;
    }
    const legacy: unknown = state.watchHistory ?? {};
    const watchHistory: Record<string, WatchHistoryEntry> = {};
    if (legacy && typeof legacy === "object") {
      for (const [id, currentTime] of Object.entries(legacy)) {
        if (typeof currentTime === "number") {
          watchHistory[id] = { currentTime };
        }
      }
    }
    return {
      ...state,
      settings,
      hiddenCues,
      hiddenContinueWatching,
      lastCuesResetAt: state.lastCuesResetAt ?? 0,
      watchHistory,
      playlists: state.playlists ?? [],
      releaseReminders: state.releaseReminders ?? {},
      repoStarred: state.repoStarred ?? false,
      likedShows: state.likedShows ?? [],
      searchHistory: state.searchHistory ?? [],
    } as AppState;
  },
};
