import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { APP_STORAGE_NAME } from "@/lib/constants";
import type { Movie } from "@/types/movie";
import { storage } from "./storage";
import {
  type AppSettings,
  type AppState,
  DEFAULT_SUBTITLE_PREFS,
  type DownloadState,
  type WatchHistoryEntry,
} from "./types";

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

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      bookmarks: [],
      watchHistory: {},
      downloads: {},
      playlists: [],
      releaseReminders: {},
      repoStarred: false,
      hiddenCues: [],
      hiddenContinueWatching: [],
      lastCuesResetAt: 0,
      settings: {
        isOfflineMode: false,
        subtitlePrefs: DEFAULT_SUBTITLE_PREFS,
        playbackRate: 1,
        // 720p plays on every phone and keeps the stream light. The user can
        // pick another quality in Settings and that choice wins.
        preferredQuality: "720p",
        playerFit: "fit",
        cuesLevel: "standard",
        theme: "dark",
        creditsEnabled: true,
        watchHistoryEnabled: true,
        historyViewMode: "show",
        historyViewOverrides: {},
        downloadMode: "batch",
        starNudgeEnabled: true,
      },

      markRepoStarred: () => set({ repoStarred: true }),

      addReleaseReminder: (movie) =>
        set((state) => ({
          releaseReminders: { ...state.releaseReminders, [movie.id]: movie },
        })),

      removeReleaseReminder: (movieId) =>
        set((state) => {
          const { [movieId]: _, ...rest } = state.releaseReminders;
          return { releaseReminders: rest };
        }),

      toggleBookmark: (movie: Movie) =>
        set((state) => {
          const isBookmarked = state.bookmarks.some((m) => m.id === movie.id);
          return {
            bookmarks: isBookmarked
              ? state.bookmarks.filter((m) => m.id !== movie.id)
              : [...state.bookmarks, movie],
          };
        }),

      updateWatchHistory: (
        movieId: string,
        currentTime: number,
        movie?: Movie,
      ) =>
        set((state) => {
          // Tracking off: playback keeps its position for this session only and
          // nothing new is written to the saved history.
          if (state.settings.watchHistoryEnabled === false) return state;
          // Near-zero guard: ignore tiny seeking steps that would otherwise
          if (currentTime < 1) return state;
          // Playing a title again brings it back to Continue Watching even
          // when it was removed by hand before.
          const mediaId = movieId.replace(/:s(?:\d+|\?\?)e\d+$/, "");
          const hidden = state.hiddenContinueWatching ?? [];
          const nextHidden = hidden.includes(mediaId)
            ? hidden.filter((id) => id !== mediaId)
            : hidden;
          return {
            watchHistory: {
              ...state.watchHistory,
              [movieId]: {
                currentTime,
                movie: movie ?? state.watchHistory[movieId]?.movie,
                updatedAt: Date.now(),
              },
            },
            hiddenContinueWatching: nextHidden,
          };
        }),

      setWatched: (
        key: string,
        watched: boolean,
        movie: Movie | undefined,
        durationSeconds: number,
      ) =>
        set((state) => {
          const next = { ...state.watchHistory };
          if (watched) {
            next[key] = {
              currentTime: Math.max(durationSeconds, 1),
              movie: movie ?? next[key]?.movie,
              watched: true,
              updatedAt: Date.now(),
            };
          } else {
            delete next[key];
          }
          return { watchHistory: next };
        }),

      markEpisodesWatched: (mediaId, movie, entries) =>
        set((state) => {
          if (state.settings.watchHistoryEnabled === false) return state;
          if (entries.length === 0) return state;
          const next = { ...state.watchHistory };
          let changed = false;
          for (const { key, durationSeconds } of entries) {
            const existing = state.watchHistory[key];
            if (existing?.watched) continue;
            next[key] = {
              currentTime: Math.max(
                durationSeconds,
                existing?.currentTime ?? 0,
                1,
              ),
              movie: existing?.movie,
              watched: true,
              // Earlier episodes keep their own old date (or none), so they
              // never outrank the episode the viewer actually started.
              updatedAt: existing?.updatedAt ?? 0,
            };
            changed = true;
          }
          if (!changed) return state;
          // The marked entries stay small. One copy of the movie on the
          // show-level slot lets History resolve every episode of the show.
          if (movie && !state.watchHistory[mediaId]?.movie) {
            next[mediaId] = {
              ...(state.watchHistory[mediaId] ?? { currentTime: 0 }),
              movie,
            };
          }
          return { watchHistory: next };
        }),

      removeWatchHistoryEntry: (key: string) =>
        set((state) => {
          const next = { ...state.watchHistory };
          delete next[key];
          // An episode key has a show-level mirror slot that only repeats the
          // latest episode. Remove that mirror too so the show does not come
          // back as a second row.
          const episode = key.match(/^(.+):s\d+e\d+$/);
          if (episode) {
            const episodePrefix = `${episode[1]}:s`;
            const hasOtherEpisode = Object.keys(next).some((entryKey) =>
              entryKey.startsWith(episodePrefix),
            );
            if (!hasOtherEpisode) delete next[episode[1]];
          }
          return { watchHistory: next };
        }),

      hideFromContinueWatching: (mediaId: string) =>
        set((state) => {
          const hidden = state.hiddenContinueWatching ?? [];
          return hidden.includes(mediaId)
            ? state
            : { hiddenContinueWatching: [...hidden, mediaId] };
        }),

      unhideFromContinueWatching: (mediaId: string) =>
        set((state) => {
          const hidden = state.hiddenContinueWatching ?? [];
          return hidden.includes(mediaId)
            ? { hiddenContinueWatching: hidden.filter((id) => id !== mediaId) }
            : state;
        }),

      clearWatchHistory: () =>
        set({ watchHistory: {}, hiddenContinueWatching: [] }),

      updateDownloadState: (
        movieId: string,
        downloadState: Partial<DownloadState>,
      ) =>
        set((state) => ({
          downloads: {
            ...state.downloads,
            [movieId]: {
              ...state.downloads[movieId],
              ...downloadState,
            },
          },
        })),

      removeDownload: (movieId: string) =>
        set((state) => {
          const { [movieId]: _, ...rest } = state.downloads;
          return { downloads: rest };
        }),

      hideCue: (key) =>
        set((state) => ({
          hiddenCues: state.hiddenCues.includes(key)
            ? state.hiddenCues
            : [...state.hiddenCues, key],
        })),
      unhideCue: (key) =>
        set((state) => ({
          hiddenCues: state.hiddenCues.filter((k) => k !== key),
        })),
      resetHiddenCues: () => set({ hiddenCues: [] }),
      resetCuesPreferences: (at = Date.now()) =>
        set((state) => ({
          hiddenCues: [],
          lastCuesResetAt: at,
          settings: { ...state.settings, cuesLevel: "heavy" },
        })),

      updateSettings: (settings) =>
        set((state) => ({
          settings: { ...state.settings, ...settings },
        })),

      updateSubtitlePrefs: (prefs) =>
        set((state) => ({
          settings: {
            ...state.settings,
            subtitlePrefs: { ...state.settings.subtitlePrefs, ...prefs },
          },
        })),

      createPlaylist: (name, items) => {
        const id = `${Date.now().toString(36)}${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        const trimmed = name.trim() || "Playlist";
        set((state) => ({
          playlists: [
            {
              id,
              name: trimmed,
              createdAt: Date.now(),
              items: [...items],
            },
            ...state.playlists,
          ],
        }));
        return id;
      },

      renamePlaylist: (playlistId, name) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId
              ? { ...playlist, name: name.trim() || playlist.name }
              : playlist,
          ),
        })),

      removePlaylist: (playlistId) =>
        set((state) => ({
          playlists: state.playlists.filter(
            (playlist) => playlist.id !== playlistId,
          ),
        })),

      removePlaylistItems: (playlistId, itemIds) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId
              ? {
                  ...playlist,
                  items: playlist.items.filter(
                    (item) => !itemIds.includes(item.id),
                  ),
                }
              : playlist,
          ),
        })),
    }),
    {
      name: APP_STORAGE_NAME,
      storage: createJSONStorage(() => zustandStorage),
      // v7 adds the watch history tracking toggle; v8 adds the history view
      // mode; v9 adds the per-title view choices; v10 adds the download mode
      // and release reminders; v11 adds the GitHub star reminder and its
      // starred flag; v12 adds titles removed from Continue Watching; v13
      // drops the retired recent search list. The merge below fills new
      // fields in for older saves.
      version: 13,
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
        const settings = {
          ...state.settings,
          subtitlePrefs: prefs,
          preferredQuality: state.settings?.preferredQuality ?? "720p",
          playerFit: state.settings?.playerFit ?? "fit",
          // "Cue picks" became "Cues"; keep the old saved level.
          creditsEnabled: state.settings?.creditsEnabled !== false,
          watchHistoryEnabled: state.settings?.watchHistoryEnabled !== false,
          historyViewMode: isValidHistoryViewMode(
            state.settings?.historyViewMode,
          )
            ? state.settings.historyViewMode
            : "show",
          historyViewOverrides: Object.fromEntries(
            Object.entries(state.settings?.historyViewOverrides ?? {}).filter(
              ([, mode]) => isValidHistoryViewMode(mode),
            ),
          ),
          downloadMode:
            state.settings?.downloadMode === "oneAtATime"
              ? "oneAtATime"
              : "batch",
          starNudgeEnabled: state.settings?.starNudgeEnabled !== false,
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
          } as AppState;
        }
        const legacy = (state.watchHistory ?? {}) as unknown as Record<
          string,
          number
        >;
        const watchHistory: Record<string, WatchHistoryEntry> = {};
        for (const [id, currentTime] of Object.entries(legacy)) {
          watchHistory[id] = { currentTime };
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
        } as AppState;
      },
    },
  ),
);
