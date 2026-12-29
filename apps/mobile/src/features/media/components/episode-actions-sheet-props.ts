import type { Movie, TvEpisode } from "@/types/movie";

export interface EpisodeActionsSheetProps {
  /** The episode the sheet acts on. `null` closes the sheet. */
  episode: TvEpisode | null;
  watched: boolean;
  shareTitle?: string;
  /** Show details for the link preview. */
  shareMovie?: Movie;
  /** Plays the episode; the row's first action, repeated here. */
  onPlay?: () => void;
  onClose: () => void;
  onOpenSources?: () => void;
  onDownload?: () => void;
  onToggleWatched?: () => void;
}
