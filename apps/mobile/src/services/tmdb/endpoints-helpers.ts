import { TMDB_IMAGE_BASE_URL } from "@/lib/constants";
import { tmdbFetch } from "@/services/tmdb/client";
import { GENRE_IDS } from "@/services/tmdb/genres";
import { toMovie } from "@/services/tmdb/mappers";
import type {
  TMDBDiscoverResponse,
  TMDBMovieDetail,
  TMDBSeasonDetail,
} from "@/services/tmdb/types";
import { fetchTvMazeSeasonEpisodes } from "@/services/tvmaze/episodes";
import { mergeSeasonEpisodes, tvmazeYear } from "@/services/tvmaze/mappers";
import type { MediaType, Movie, TvEpisode } from "@/types/movie";

export const discoverMovies = async (
  page: number,
  genre?: string,
): Promise<{ items: Movie[]; totalPages: number }> => {
  const params: Record<string, string | number> = {
    page,
    sort_by: "popularity.desc",
  };
  const ids = GENRE_IDS[genre ?? ""];
  if (ids?.movie) params.with_genres = ids.movie;

  const data = await tmdbFetch<TMDBDiscoverResponse>("/discover/movie", params);
  return {
    items: data.results.map((item) => toMovie(item, "movie")),
    totalPages: data.total_pages,
  };
};

export const discoverByGenres = async (
  mediaType: MediaType,
  genreIds: number[],
  page = 1,
): Promise<Movie[]> => {
  const params: Record<string, string | number> = {
    page,
  };
  if (genreIds.length > 0) params.with_genres = genreIds.join(",");
  const data = await tmdbFetch<TMDBDiscoverResponse>(
    `/discover/${mediaType}`,
    params,
  );
  return data.results.map((item) => toMovie(item, mediaType));
};

export const toEpisodes = (
  data: TMDBSeasonDetail,
  seasonNumber: number,
): TvEpisode[] =>
  (data.episodes ?? []).map((episode) => ({
    id: episode.id,
    name: episode.name || `Episode ${episode.episode_number ?? ""}`,
    episodeNumber: episode.episode_number ?? 0,
    seasonNumber: episode.season_number ?? seasonNumber,
    airDate: episode.air_date ?? "",
    overview: episode.overview ?? "",
    rating: episode.vote_average ?? 0,
    runtime: episode.runtime ?? 0,
    stillUrl: episode.still_path
      ? `${TMDB_IMAGE_BASE_URL}/w300${episode.still_path}`
      : "",
  }));

export const fetchTvMazeFallback = async (
  tmdbId: number,
  seasonNumber: number,
): Promise<TvEpisode[]> => {
  try {
    // The same request as fetchMediaDetail, so a show already open on screen
    // answers from the TMDB disk copy.
    const detail = await tmdbFetch<TMDBMovieDetail>(`/tv/${tmdbId}`, {
      append_to_response: "external_ids",
    });
    const seasonYear = tvmazeYear(
      detail.seasons?.find((season) => season.season_number === seasonNumber)
        ?.air_date,
    );
    return await fetchTvMazeSeasonEpisodes({
      tmdbId,
      imdbId: detail.external_ids?.imdb_id ?? undefined,
      title: detail.name ?? detail.title ?? "",
      firstAirYear: tvmazeYear(detail.first_air_date),
      seasonNumber,
      seasonYear,
    });
  } catch {
    return [];
  }
};

export const fetchSeasonEpisodesWithFallback = async (
  tmdbId: number,
  seasonNumber: number,
): Promise<TvEpisode[]> => {
  const seasonPromise = tmdbFetch<TMDBSeasonDetail>(
    `/tv/${tmdbId}/season/${seasonNumber}`,
  );
  const fallbackPromise = fetchTvMazeFallback(tmdbId, seasonNumber);
  const [data, fallback] = await Promise.all([seasonPromise, fallbackPromise]);
  return mergeSeasonEpisodes(toEpisodes(data, seasonNumber), fallback);
};
