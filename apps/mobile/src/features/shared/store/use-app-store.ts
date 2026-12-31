import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createAppStoreBookmarkActions } from "@/features/shared/store/app-store-bookmark-actions";
import { createAppStoreCueActions } from "@/features/shared/store/app-store-cue-actions";
import { createAppStoreDownloadActions } from "@/features/shared/store/app-store-download-actions";
import { createAppStoreEpisodeActions } from "@/features/shared/store/app-store-episode-actions";
import { createAppStoreHistoryActions } from "@/features/shared/store/app-store-history-actions";
import { appStorePersistOptions } from "@/features/shared/store/app-store-persist-options";
import { createAppStorePlaylistActions } from "@/features/shared/store/app-store-playlist-actions";
import { createAppStoreSettingsActions } from "@/features/shared/store/app-store-settings-actions";
import {
  type AppState,
  DEFAULT_SUBTITLE_PREFS,
} from "@/features/shared/store/types";

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      bookmarks: [],
      likedShows: [],
      searchHistory: [],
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
        theme: "device",
        creditsEnabled: true,
        watchHistoryEnabled: true,
        historyViewMode: "show",
        historyViewOverrides: {},
        downloadMode: "batch",
        starNudgeEnabled: true,
        markPreviousEpisodes: "ask",
        helpersEnabled: true,
        sourcePickMode: "auto",
      },
      ...createAppStoreBookmarkActions(set),
      ...createAppStoreHistoryActions(set),
      ...createAppStoreEpisodeActions(set),
      ...createAppStoreDownloadActions(set),
      ...createAppStoreCueActions(set),
      ...createAppStoreSettingsActions(set),
      ...createAppStorePlaylistActions(set),
    }),
    appStorePersistOptions,
  ),
);
