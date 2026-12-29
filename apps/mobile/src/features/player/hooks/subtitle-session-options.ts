import type { PlaybackState } from "@/features/player/hooks/use-playback-state";
import type { MediaType } from "@/types/movie";

export type SubtitleStatus = "idle" | "loading" | "found" | "none";

export interface SubtitleSessionOptions {
  isLocal: boolean;
  downloadId?: string;
  /** Used to auto-fetch a subtitle (E2). */
  imdbId?: string;
  /** Used to look up the IMDb id when the record has none. */
  tmdbId?: number;
  mediaType?: MediaType;
  season?: number;
  episode?: number;
  ended: boolean;
  setIsPlaying: PlaybackState["setIsPlaying"];
  interactControls: () => void;
}
