import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import type { WatchHistoryEntry } from "@/features/shared/store/types";
import type { Movie, TvEpisode } from "@/types/movie";

interface EpisodeProgressContext {
  mediaId: string | null;
  season: number;
  movie: Movie | null;
  watchHistory: Record<string, WatchHistoryEntry>;
}

/** The season an episode belongs to, with the screen season as a fallback. */
export const episodeSeasonOf = (
  episode: TvEpisode,
  fallback?: number,
): number => episode.seasonNumber || fallback || 1;

export const episodeKeyOf = (episode: TvEpisode, fallback?: number): string =>
  `${episodeSeasonOf(episode, fallback)}:${episode.episodeNumber}`;

export const episodeBadgeLabel = (
  episode: TvEpisode,
  fallback?: number,
): string => `S${episodeSeasonOf(episode, fallback)}E${episode.episodeNumber}`;

export const episodeWatchedToast = (
  episode: TvEpisode,
  fallback: number,
  showSeason: boolean,
  watched: boolean,
): string =>
  showSeason
    ? `${episodeBadgeLabel(episode, fallback)} marked ${watched ? "watched" : "unwatched"}.`
    : `Episode ${episode.episodeNumber} marked ${watched ? "watched" : "unwatched"}.`;

interface ProcessEpisodesArgs extends EpisodeProgressContext {
  episodes: TvEpisode[] | undefined;
  searchQuery: string;
  status: "all" | "watched" | "unwatched";
  sortBy: "episode" | "rating" | "date";
}

export const episodeRuntimeSeconds = (
  episode: TvEpisode,
  movie: Movie | null,
): number =>
  (episode.runtime > 0 ? episode.runtime : (movie?.runtime ?? 0)) * 60;

export const episodeProgressFor = (
  episode: TvEpisode,
  context: EpisodeProgressContext,
): number | undefined => {
  const { mediaId, season, movie, watchHistory } = context;
  if (!mediaId) return undefined;
  const episodeSeason = episodeSeasonOf(episode, season);
  const entry =
    watchHistory[watchKeyFor(mediaId, episodeSeason, episode.episodeNumber)];
  if (!entry?.currentTime) return undefined;
  const runtime = episodeRuntimeSeconds(episode, movie);
  if (runtime <= 0) return undefined;
  return (entry.currentTime / runtime) * 100;
};

export const episodeIsWatched = (
  episode: TvEpisode,
  context: EpisodeProgressContext,
): boolean => {
  const { mediaId, season, watchHistory } = context;
  if (!mediaId) return false;
  const episodeSeason = episodeSeasonOf(episode, season);
  const entry =
    watchHistory[watchKeyFor(mediaId, episodeSeason, episode.episodeNumber)];
  if (!entry) return false;
  if (entry.watched) return true;
  const runtime = episodeRuntimeSeconds(episode, context.movie);
  return runtime > 0 && entry.currentTime / runtime >= 0.95;
};

export const processEpisodes = ({
  episodes,
  searchQuery,
  status,
  sortBy,
  mediaId,
  season,
  movie,
  watchHistory,
}: ProcessEpisodesArgs): TvEpisode[] => {
  if (!episodes) return [];
  let result = [...episodes];
  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    result = result.filter(
      (ep) =>
        ep.name?.toLowerCase().includes(q) ||
        String(ep.episodeNumber).includes(q) ||
        (ep.airDate ?? "").includes(q),
    );
  }
  if (status !== "all" && mediaId) {
    result = result.filter((ep) => {
      const entry =
        watchHistory[
          watchKeyFor(mediaId, episodeSeasonOf(ep, season), ep.episodeNumber)
        ];
      let watched = false;
      if (entry) {
        if (entry.watched) {
          watched = true;
        } else {
          const runtime = episodeRuntimeSeconds(ep, movie);
          watched = runtime > 0 && entry.currentTime / runtime >= 0.95;
        }
      }
      return status === "watched" ? watched : !watched;
    });
  }
  const seasonOf = (episode: TvEpisode) => episodeSeasonOf(episode, season);
  switch (sortBy) {
    case "rating":
      result.sort(
        (a, b) =>
          (b.rating ?? 0) - (a.rating ?? 0) ||
          seasonOf(a) - seasonOf(b) ||
          a.episodeNumber - b.episodeNumber,
      );
      break;
    case "date":
      result.sort(
        (a, b) =>
          (b.airDate ?? "").localeCompare(a.airDate ?? "") ||
          seasonOf(b) - seasonOf(a) ||
          b.episodeNumber - a.episodeNumber,
      );
      break;
    default:
      result.sort(
        (a, b) =>
          seasonOf(a) - seasonOf(b) || a.episodeNumber - b.episodeNumber,
      );
      break;
  }
  return result;
};
