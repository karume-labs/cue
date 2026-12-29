import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";

export const createAppStorePlaylistActions = (
  set: AppStoreSet,
): Pick<
  AppState,
  "createPlaylist" | "renamePlaylist" | "removePlaylist" | "removePlaylistItems"
> => ({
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
});
