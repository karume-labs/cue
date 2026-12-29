import type { TvEpisode } from "@/types/movie";

export {
  plainSummary,
  TvMazeEpisode,
  toTvMazeEpisode,
} from "@/services/tvmaze/mappers-helpers";

// The parts of the TVmaze API this app reads. TVmaze fills the episodes that
// TMDB does not list for a season.

export interface TvMazeShow {
  id?: number;
  name?: string;
  premiered?: string | null;
  externals?: { imdb?: string | null } | null;
}

export interface TvMazeSearchResult {
  show?: TvMazeShow;
}

export interface TvMazeSeason {
  id?: number;
  number?: number | null;
  premiereDate?: string | null;
}

/** The year at the start of a date, e.g. 1963 for "1963-04-01". */
export const tvmazeYear = (date?: string | null): number | undefined => {
  const match = /^(\d{4})/.exec(date ?? "");
  return match ? Number(match[1]) : undefined;
};

/** A title reduced to lowercase words, so "The Office" also matches "the office". */
export const normalizeTitle = (title: string): string =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Picks the TVmaze show that is the same show as the TMDB record: the IMDb id
 * matches, or the name matches and the first air year matches. No match means
 * no fallback episodes, never another show's episodes.
 */
export const pickTvMazeShow = (
  results: TvMazeSearchResult[],
  tmdb: { title: string; year?: number; imdbId?: string },
): TvMazeShow | undefined => {
  const shows = results
    .map((result) => result.show)
    .filter((show): show is TvMazeShow => Boolean(show?.id));
  if (tmdb.imdbId) {
    const byImdb = shows.find((show) => show.externals?.imdb === tmdb.imdbId);
    if (byImdb) return byImdb;
  }
  const wanted = normalizeTitle(tmdb.title);
  if (!wanted) return undefined;
  const named = shows.filter(
    (show) => show.name != null && normalizeTitle(show.name) === wanted,
  );
  if (named.length === 0) return undefined;
  if (tmdb.year != null) {
    return named.find((show) => tvmazeYear(show.premiered) === tmdb.year);
  }
  return named.length === 1 ? named[0] : undefined;
};

/**
 * Picks the TVmaze season for a TMDB season. Most shows use the same season
 * numbers; a daily show numbered by year (General Hospital) uses the year of
 * the season's air date as its season number. A season from another year is
 * left out, because the two sites number seasons differently.
 */
export const pickTvMazeSeason = (
  seasons: TvMazeSeason[],
  tmdbSeasonNumber: number,
  tmdbSeasonYear?: number,
): TvMazeSeason | undefined => {
  const usable = seasons.filter((season) => Boolean(season?.id));
  if (tmdbSeasonYear != null) {
    const byNumber = usable.find(
      (season) =>
        season.number === tmdbSeasonNumber &&
        tvmazeYear(season.premiereDate) === tmdbSeasonYear,
    );
    if (byNumber) return byNumber;
    return usable.find((season) => season.number === tmdbSeasonYear);
  }
  const byNumber = usable.filter(
    (season) => season.number === tmdbSeasonNumber,
  );
  return byNumber.length === 1 ? byNumber[0] : undefined;
};

/**
 * TMDB episodes first; TVmaze adds only the episodes TMDB does not list. An
 * episode with the same number or the same air date is already there.
 */
export const mergeSeasonEpisodes = (
  tmdbEpisodes: TvEpisode[],
  fallbackEpisodes: TvEpisode[],
): TvEpisode[] => {
  if (fallbackEpisodes.length === 0) return tmdbEpisodes;
  const numbers = new Set(tmdbEpisodes.map((episode) => episode.episodeNumber));
  const dates = new Set(
    tmdbEpisodes.map((episode) => episode.airDate).filter(Boolean),
  );
  const added: TvEpisode[] = [];
  for (const episode of fallbackEpisodes) {
    if (numbers.has(episode.episodeNumber)) continue;
    if (episode.airDate && dates.has(episode.airDate)) continue;
    numbers.add(episode.episodeNumber);
    if (episode.airDate) dates.add(episode.airDate);
    added.push(episode);
  }
  if (added.length === 0) return tmdbEpisodes;
  return [...tmdbEpisodes, ...added].sort(
    (a, b) => a.episodeNumber - b.episodeNumber,
  );
};
