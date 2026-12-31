import type { TvEpisode } from "@/types/movie";

export interface EpisodeRowProps {
  episode: TvEpisode;
  /** Show a spinner on the play button while this episode resolves a source. */
  loading?: boolean;
  /** Show a spinner while the episode download resolves its source. */
  downloading?: boolean;
  /** 0–100 watch progress, shows a thin bar under the row. */
  progress?: number;
  onPlay: () => void;
  /** Opens the sheet with the other actions (source, download, share). */
  onMore?: () => void;
  /** One tap marks this episode watched, or not watched again. */
  onToggleWatched?: () => void;
  /** True when the episode is finished or was marked watched by hand. */
  watched?: boolean;
  /** True while the air date is in the future: the episode cannot play. */
  notAired?: boolean;
  /** True when a deep link landed on this row: the row flashes a few times. */
  highlighted?: boolean;
  /** Called when the deep-link flash has finished. */
  onFlashEnd?: () => void;
  /** Show the season in the thumbnail badge, for example S2E3. */
  showSeason?: boolean;
}

export const useEpisodeRowState = ({
  episode,
  loading,
  downloading,
  progress,
  onPlay,
  onMore,
  onToggleWatched,
  watched,
  notAired,
  highlighted = false,
  onFlashEnd,
  showSeason = false,
}: EpisodeRowProps) => {
  return {
    downloading,
    episode,
    highlighted,
    loading,
    notAired,
    onFlashEnd,
    onMore,
    onPlay,
    onToggleWatched,
    progress,
    showSeason,
    watched,
  };
};
