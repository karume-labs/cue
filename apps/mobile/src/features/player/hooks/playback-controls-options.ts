import type { TextTrack } from "react-native-video";
import type { PlaybackState } from "@/features/player/hooks/use-playback-state";
import type { PlayerCastState } from "@/features/player/hooks/use-player-cast";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";

export interface PlaybackControlsOptions {
  state: PlaybackState;
  route: PlayerRoute;
  cast: PlayerCastState;
  saveProgress: (time: number) => void;
  setShowControls: (visible: boolean) => void;
  interactControls: () => void;
  setUpNextDismissed: (dismissed: boolean) => void;
  setEmbeddedTracks: (tracks: TextTrack[]) => void;
  /** Called once the video has loaded and playback can start. */
  onPlaybackStarted?: () => void;
}
