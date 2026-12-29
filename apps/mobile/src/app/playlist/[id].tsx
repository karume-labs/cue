import { PlaylistDetailScreenContent } from "@/features/playlists/components/PlaylistDetailScreenContent";
import { usePlaylistDetailScreenState } from "@/features/playlists/components/use-playlist-detail-screen-state";

const PlaylistDetailScreen = () => {
  const state = usePlaylistDetailScreenState();
  return <PlaylistDetailScreenContent state={state} />;
};

export default PlaylistDetailScreen;
