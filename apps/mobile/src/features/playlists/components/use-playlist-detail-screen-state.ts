import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { playPlaylistItems } from "@/features/playlists/services/playback";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Playlist, PlaylistItem } from "@/types/playlist";

export const usePlaylistDetailScreenState = () => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const playlistId = Array.isArray(params.id) ? params.id[0] : params.id;

  const playlists = useAppStore((state) => state.playlists);
  const removePlaylist = useAppStore((state) => state.removePlaylist);
  const removePlaylistItems = useAppStore((state) => state.removePlaylistItems);

  const playlist: Playlist | undefined = playlists.find(
    (playlist) => playlist.id === playlistId,
  );
  const [pendingDelete, setPendingDelete] = useState(false);

  const handlePlay = (items: PlaylistItem[], index: number) => {
    playPlaylistItems(items, index);
  };
  return {
    handlePlay,
    insets,
    pendingDelete,
    playlist,
    removePlaylist,
    removePlaylistItems,
    setPendingDelete,
  };
};
