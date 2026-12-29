import {
  useMovieDetailsQuery,
  useSeasonEpisodesQuery,
} from "@/features/discover/services/queries";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { MediaType } from "@/types/movie";

interface PlayerMediaOptions {
  mediaType: MediaType;
  tmdbId: number;
  isLocal: boolean;
  /** A link from the user's own source: no TMDB record exists for it. */
  isDirect?: boolean;
  mediaId: string;
  downloadId?: string;
  activeSeason?: number;
  activeEpisodeNum?: number;
}

// Resolves the movie being played. Local playback must not depend on the
// network, so it reads the persisted download/watch-history snapshot instead
// of the TMDB query; only the stream flow waits for remote metadata.
export const usePlayerMedia = (options: PlayerMediaOptions) => {
  const {
    mediaType,
    tmdbId,
    isLocal,
    isDirect,
    mediaId,
    downloadId,
    activeSeason,
    activeEpisodeNum,
  } = options;
  const localDownloadMovie = useAppStore((state) =>
    isLocal && downloadId ? state.downloads[downloadId]?.movie : undefined,
  );
  const localHistoryMovie = useAppStore((state) =>
    isLocal ? state.watchHistory[mediaId]?.movie : undefined,
  );

  // A direct link has no TMDB id, so never ask the API for it.
  const { data: queryMovie, isLoading: isQueryLoading } = useMovieDetailsQuery(
    mediaType,
    tmdbId,
    { enabled: !isLocal && !isDirect },
  );

  // Episode metadata for the active season - powers the "Up Next" card and the
  // in-player episode switcher.
  const { data: seasonEpisodes } = useSeasonEpisodesQuery(
    tmdbId,
    activeSeason,
    {
      enabled: !isDirect && mediaType === "tv" && activeSeason != null,
    },
  );

  const localMovie = localDownloadMovie ?? localHistoryMovie;

  const movie = localMovie ?? queryMovie;

  // Loading backdrop: the episode still when the episode list already holds
  // it, else the poster, else nothing (the plain spinner).
  const activeEpisode =
    mediaType === "tv" && activeEpisodeNum != null && seasonEpisodes
      ? seasonEpisodes.find(
          (episode) => episode.episodeNumber === activeEpisodeNum,
        )
      : undefined;
  const loadingImageUri =
    activeEpisode?.stillUrl ||
    movie?.large_cover_image ||
    movie?.background_image ||
    movie?.medium_cover_image ||
    movie?.small_cover_image ||
    undefined;

  return { movie, seasonEpisodes, isQueryLoading, loadingImageUri };
};
