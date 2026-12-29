import { buildPreviousEpisodeMarks } from "@/features/media/utils/previous-episode-marks";
import { useAppStore } from "@/features/shared/store/use-app-store";
import {
  fetchSeasonEpisodes,
  readCachedSeasonEpisodes,
} from "@/services/tmdb/endpoints";
import type { Movie, TvEpisode } from "@/types/movie";

// One run per episode start, even if the video reports load more than once.
const inFlight = new Set<string>();

const loadSeasonEpisodes = async (
  tmdbId: number,
  seasonNumber: number,
  known?: TvEpisode[],
): Promise<TvEpisode[] | undefined> => {
  if (known && known.length > 0) return known;
  const cached = readCachedSeasonEpisodes(tmdbId, seasonNumber);
  if (cached && cached.length > 0) return cached;
  try {
    const episodes = await fetchSeasonEpisodes(tmdbId, seasonNumber);
    return episodes.length > 0 ? episodes : undefined;
  } catch {
    // Offline or no key: mark what the cache and current season provide.
    return undefined;
  }
};

/**
 * Marks all earlier seasons and all earlier episodes of the current season as
 * watched when an episode starts in the middle of a show. The episode that is
 * starting is left alone so it keeps its real progress.
 */
export const markPreviousEpisodesWatched = async ({
  movie,
  season,
  episode,
  currentSeasonEpisodes,
}: {
  movie: Movie;
  season: number;
  episode: number;
  currentSeasonEpisodes?: TvEpisode[];
}): Promise<void> => {
  if (movie.mediaType !== "tv") return;
  const tmdbId = movie.tmdbId;
  if (!tmdbId || !Number.isFinite(tmdbId)) return;
  const targetSeason = Math.floor(season);
  const targetEpisode = Math.floor(episode);
  if (!Number.isFinite(targetSeason) || !Number.isFinite(targetEpisode)) {
    return;
  }
  if (targetSeason < 1 || targetEpisode < 1) return;
  if (targetSeason === 1 && targetEpisode === 1) return;

  const mediaId = `tv:${tmdbId}`;
  const runKey = `${mediaId}:s${targetSeason}e${targetEpisode}`;
  if (inFlight.has(runKey)) return;
  if (useAppStore.getState().settings.watchHistoryEnabled === false) return;

  inFlight.add(runKey);
  try {
    // Walk every season number before the target, even when the cached
    // season count is stale; a missing season simply returns no episodes.
    const seasonNumbers: number[] = [];
    for (let s = 1; s < targetSeason; s += 1) {
      seasonNumbers.push(s);
    }
    seasonNumbers.push(targetSeason);

    const loaded = await Promise.all(
      seasonNumbers.map(async (seasonNumber) => {
        const episodes = await loadSeasonEpisodes(
          tmdbId,
          seasonNumber,
          seasonNumber === targetSeason ? currentSeasonEpisodes : undefined,
        );
        return episodes ? { season: seasonNumber, episodes } : undefined;
      }),
    );
    const seasons = loaded.filter(
      (item): item is { season: number; episodes: TvEpisode[] } => item != null,
    );
    const marks = buildPreviousEpisodeMarks({
      mediaId,
      movie,
      season: targetSeason,
      episode: targetEpisode,
      seasons,
    });
    if (marks.length === 0) return;

    useAppStore.getState().markEpisodesWatched(mediaId, movie, marks);
  } finally {
    inFlight.delete(runKey);
  }
};
