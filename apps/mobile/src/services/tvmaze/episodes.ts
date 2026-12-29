import {
  pickTvMazeSeason,
  pickTvMazeShow,
  type TvMazeEpisode,
  type TvMazeSearchResult,
  type TvMazeSeason,
  type TvMazeShow,
  toTvMazeEpisode,
} from "@/services/tvmaze/mappers";
import type { TvEpisode } from "@/types/movie";

// TVmaze (api.tvmaze.com) is the free, no-key episode source that fills the
// episodes TMDB does not list for a season. Only the gaps are used: TMDB
// episodes stay as they are (see mergeSeasonEpisodes).

const TVMAZE_API_BASE_URL = "https://api.tvmaze.com";
// A slow TVmaze answer must not hold a season screen. After this the list
// keeps the TMDB episodes only.
const REQUEST_TIMEOUT_MS = 8000;

export interface TvMazeSeasonLookup {
  /** TMDB id of the show: the key for the per-run caches. */
  tmdbId: number;
  imdbId?: string;
  title: string;
  firstAirYear?: number;
  /** TMDB season number: the number the app shows and the sources use. */
  seasonNumber: number;
  /** Year of the TMDB season's air date, when TMDB gives one. */
  seasonYear?: number;
}

const getJson = async <T>(path: string): Promise<T | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${TVMAZE_API_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T | null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// One lookup per show and one list per season per app run. Promises are kept
// so two screens opened together share the same requests.
const showCache = new Map<number, Promise<number | null>>();
const seasonsCache = new Map<number, Promise<TvMazeSeason[]>>();
const episodesCache = new Map<number, Promise<TvMazeEpisode[]>>();

const resolveShowId = (lookup: TvMazeSeasonLookup): Promise<number | null> => {
  const cached = showCache.get(lookup.tmdbId);
  if (cached) return cached;
  const pending = (async () => {
    // The IMDb lookup answers with a redirect to the show, which fetch
    // follows. Only a real show object with an id counts.
    if (lookup.imdbId) {
      const byImdb = await getJson<TvMazeShow>(
        `/lookup/shows?imdb=${encodeURIComponent(lookup.imdbId)}`,
      );
      if (byImdb?.id) return byImdb.id;
    }
    if (!lookup.title) return null;
    const results = await getJson<TvMazeSearchResult[]>(
      `/search/shows?q=${encodeURIComponent(lookup.title)}`,
    );
    const show = pickTvMazeShow(results ?? [], {
      title: lookup.title,
      year: lookup.firstAirYear,
      imdbId: lookup.imdbId,
    });
    return show?.id ?? null;
  })();
  showCache.set(lookup.tmdbId, pending);
  return pending;
};

const loadSeasons = (showId: number): Promise<TvMazeSeason[]> => {
  const cached = seasonsCache.get(showId);
  if (cached) return cached;
  const pending = getJson<TvMazeSeason[]>(`/shows/${showId}/seasons`).then(
    (seasons) => (Array.isArray(seasons) ? seasons : []),
  );
  seasonsCache.set(showId, pending);
  return pending;
};

const loadSeasonEpisodes = (seasonId: number): Promise<TvMazeEpisode[]> => {
  const cached = episodesCache.get(seasonId);
  if (cached) return cached;
  const pending = getJson<TvMazeEpisode[]>(
    `/seasons/${seasonId}/episodes`,
  ).then((episodes) => (Array.isArray(episodes) ? episodes : []));
  episodesCache.set(seasonId, pending);
  return pending;
};

/**
 * The TVmaze episodes of one TMDB season. An offline device, a slow answer or
 * a show TVmaze does not have gives an empty list, never an error.
 */
export const fetchTvMazeSeasonEpisodes = async (
  lookup: TvMazeSeasonLookup,
): Promise<TvEpisode[]> => {
  try {
    const showId = await resolveShowId(lookup);
    if (!showId) return [];
    const seasons = await loadSeasons(showId);
    const season = pickTvMazeSeason(
      seasons,
      lookup.seasonNumber,
      lookup.seasonYear,
    );
    if (!season?.id) return [];
    const episodes = await loadSeasonEpisodes(season.id);
    const mapped: TvEpisode[] = [];
    for (const episode of episodes) {
      const mappedEpisode = toTvMazeEpisode(episode, lookup.seasonNumber);
      if (mappedEpisode) mapped.push(mappedEpisode);
    }
    return mapped;
  } catch {
    return [];
  }
};
