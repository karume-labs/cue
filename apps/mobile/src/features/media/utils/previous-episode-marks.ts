import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import type { Movie, TvEpisode } from "@/types/movie";

export interface PreviousEpisodeMark {
  key: string;
  durationSeconds: number;
}

/**
 * Builds the watch-history entries for every episode before the one starting:
 * every episode of earlier seasons, and every earlier episode of the current
 * season. The episode being started is never included.
 */
export const buildPreviousEpisodeMarks = ({
  mediaId,
  movie,
  season,
  episode,
  seasons,
}: {
  mediaId: string;
  movie: Movie;
  season: number;
  episode: number;
  seasons: { season: number; episodes: TvEpisode[] }[];
}): PreviousEpisodeMark[] => {
  const fallbackMinutes = movie.runtime > 0 ? movie.runtime : 0;
  const marks: PreviousEpisodeMark[] = [];
  const seen = new Set<string>();

  for (const item of seasons) {
    const seasonNumber = item.season;
    if (!Number.isFinite(seasonNumber) || seasonNumber < 1) continue;
    if (seasonNumber > season) continue;
    if (seasonNumber === season && episode <= 1) continue;
    for (const ep of item.episodes) {
      const episodeNumber = ep.episodeNumber;
      if (!Number.isFinite(episodeNumber) || episodeNumber <= 0) continue;
      if (seasonNumber === season && episodeNumber >= episode) continue;
      const key = watchKeyFor(mediaId, seasonNumber, episodeNumber);
      if (seen.has(key)) continue;
      seen.add(key);
      const minutes = ep.runtime > 0 ? ep.runtime : fallbackMinutes;
      marks.push({ key, durationSeconds: minutes * 60 });
    }
  }

  return marks;
};
