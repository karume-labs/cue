import type { TextTrack } from "react-native-video";
import type { PlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerCastState } from "@/features/player/hooks/use-player-cast";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import type { Movie } from "@/types/movie";

// Time for the window to start turning back to portrait before the player pops.
// Short on purpose: the player fades out while it happens.
export const EXIT_ROTATE_MS = 160;

export interface PlaybackSessionOptions {
  route: PlayerRoute;
  movie: Movie | undefined;
  state: PlaybackState;
  cast: PlayerCastState;
  setShowControls: (visible: boolean) => void;
  interactControls: () => void;
  setUpNextDismissed: (dismissed: boolean) => void;
  setEmbeddedTracks: (tracks: TextTrack[]) => void;
  /** Called once the video has loaded and playback can start. */
  onPlaybackStarted?: () => void;
}
