import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import type { WatchHistoryEntry } from "@/features/shared/store/types";
import type { Movie, TvEpisode } from "@/types/movie";

interface EpisodeProgressContext {
  mediaId: string | null;
  season: number;
  movie: Movie | null;
  watchHistory: Record<string, WatchHistoryEntry>;
}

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
  const entry =
    watchHistory[watchKeyFor(mediaId, season, episode.episodeNumber)];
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
  const entry =
    watchHistory[watchKeyFor(mediaId, season, episode.episodeNumber)];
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
        watchHistory[watchKeyFor(mediaId, season, ep.episodeNumber)];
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
  switch (sortBy) {
    case "rating":
      result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      break;
    case "date":
      result.sort(
        (a, b) =>
          (b.airDate ?? "").localeCompare(a.airDate ?? "") ||
          b.episodeNumber - a.episodeNumber,
      );
      break;
    default:
      result.sort((a, b) => a.episodeNumber - b.episodeNumber);
      break;
  }
  return result;
};
