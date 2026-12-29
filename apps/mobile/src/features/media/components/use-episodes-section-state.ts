import type { ForwardedRef } from "react";
import { useEffect, useState } from "react";
import type {
  EpisodeStatusFilter,
  SeasonEpisodesSectionHandle,
  SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import type { EpisodeScrubRange } from "@/features/media/hooks/use-episode-scrubber";
import { watchedSeasonsFor } from "@/features/media/utils/watched-seasons";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Movie, TvEpisode } from "@/types/movie";

export interface EpisodesSectionProps {
  movie: Movie;
  seasons: number[];
  activeSeason: number | undefined;
  episodes: TvEpisode[] | undefined;
  episodesLoading: boolean;
  loadingEpisode: number | null;
  loadingDownloadEpisode?: number | null;
  onSelectSeason: (season: number) => void;
  onPlayEpisode: (season: number, episode: number) => void;
  onDownloadEpisode: (episode: TvEpisode) => void;
  onOpenSources: (episode: TvEpisode) => void;
  /** Episode a deep link asked for: scroll there and flash the row. */
  targetEpisode?: { episode: number; focus: string } | null;
  /** Lets the screen scroll its scroll view to the target row. */
  onRevealEpisode?: (
    measureInWindow: (callback: (x: number, y: number) => void) => void,
  ) => void;
  /** Reports the number of episodes in the list to scrub through. */
  onEpisodeCountChange?: (count: number) => void;
  /** Current scroll offset of the screen's scroll view. */
  getScrollY?: () => number;
  /** Moves the screen's scroll view to a content offset. */
  scrollToY?: (y: number, animated: boolean) => void;
  /** Reports where the rows sit in the scroll content, or null when none show. */
  onScrubRange?: (range: EpisodeScrubRange | null) => void;
}

export const useEpisodesSectionState = (
  {
    movie,
    seasons,
    activeSeason,
    episodes,
    episodesLoading,
    loadingEpisode,
    loadingDownloadEpisode,
    onSelectSeason,
    onPlayEpisode,
    onDownloadEpisode,
    onOpenSources,
    targetEpisode,
    onRevealEpisode,
    onEpisodeCountChange,
    getScrollY,
    scrollToY,
    onScrubRange,
  }: EpisodesSectionProps,
  ref: ForwardedRef<SeasonEpisodesSectionHandle>,
) => {
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("episode");
  const [status, setStatus] = useState<EpisodeStatusFilter>("all");
  // A shared link to an episode clears the list filters so that episode is
  // always in the list it has to scroll to.
  useEffect(() => {
    if (!targetEpisode) return;
    setSearchQuery("");
    setStatus("all");
    setSortBy("episode");
  }, [targetEpisode]);
  // The toolbar is a control, not fetched data: show it while episodes load so
  // the page does not jump when the list arrives.
  const showToolbar = episodesLoading || (episodes && episodes.length > 0);
  const episodeList = episodes ?? [];
  const mediaIdForShow = `${movie.mediaType}:${movie.tmdbId}`;
  const watchedSeasons = watchedSeasonsFor({
    mediaId: mediaIdForShow,
    seasons,
    watchHistory,
    episodeRuntimeSeconds: (movie.runtime ?? 0) * 60,
  });
  return {
    activeSeason,
    episodeList,
    episodes,
    episodesLoading,
    getScrollY,
    loadingDownloadEpisode,
    loadingEpisode,
    movie,
    onDownloadEpisode,
    onEpisodeCountChange,
    onOpenSources,
    onPlayEpisode,
    onRevealEpisode,
    onScrubRange,
    onSelectSeason,
    ref,
    scrollToY,
    searchQuery,
    seasons,
    setSearchQuery,
    setSortBy,
    setStatus,
    setWatched,
    showToolbar,
    sortBy,
    status,
    targetEpisode,
    watchHistory,
    watchedSeasons,
  };
};
