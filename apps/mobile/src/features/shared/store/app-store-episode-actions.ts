import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";
import type { Movie } from "@/types/movie";

export const createAppStoreEpisodeActions = (
  set: AppStoreSet,
): Pick<
  AppState,
  "setWatched" | "markEpisodesWatched" | "removeWatchHistoryEntry"
> => ({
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
          currentTime: Math.max(durationSeconds, existing?.currentTime ?? 0, 1),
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
});
