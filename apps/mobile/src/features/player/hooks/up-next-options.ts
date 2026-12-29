import type {
  PlaybackState,
  ResumeMode,
} from "@/features/player/hooks/use-playback-state";
import type { MediaType, Movie, TvEpisode } from "@/types/movie";

export interface UpNextOptions {
  mediaType: MediaType;
  movie: Movie | undefined;
  seasonEpisodes: TvEpisode[] | undefined;
  activeEpisodeNum: number | undefined;
  isLocal: boolean;
  hash?: string;
  magnet?: string;
  ended: boolean;
  setSwitchTarget: (target: { season: number; episode: number } | null) => void;
  setSwitchFileIndex: (index: number | undefined) => void;
  setIsSwitchLoading: (loading: boolean) => void;
  setResumeMode: (mode: ResumeMode) => void;
  setShowControls: (visible: boolean) => void;
  interactControls: () => void;
  state: PlaybackState;
}
