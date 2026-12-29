import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import type { PlaybackState } from "@/features/player/hooks/use-playback-state";
import type { Movie } from "@/types/movie";

export interface PlayerCastOptions {
  movie: Movie | undefined;
  mode?: string;
  magnet?: string;
  hash?: string;
  /** The file of a pack the phone plays, so the TV gets the same one. */
  fileIndex?: number;
  isLocal: boolean;
  downloadId?: string;
  savedCurrentTime: number;
  subtitleTracks: SubtitleTrackOption[];
  state: PlaybackState;
}
