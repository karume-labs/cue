import type { Movie } from "@/types/movie";

// \"New episode\" state: a show whose latest episode aired less than 24 h ago.
// The state needs no timer: the air date is compared with the clock every
// render, so the label is gone 24 h after the air time by itself.

export const NEW_EPISODE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** True when the show's latest episode aired inside the last 24 hours. */
export const isNewEpisode = (
  movie: Movie,
  now: number = Date.now(),
): boolean => {
  if (movie.mediaType !== "tv" || !movie.lastEpisodeAir) return false;
  const aired = Date.parse(movie.lastEpisodeAir);
  if (Number.isNaN(aired)) return false;
  const age = now - aired;
  return age >= 0 && age < NEW_EPISODE_WINDOW_MS;
};

/** Ids of the titles that show the \"New episode\" label right now. */
export const newEpisodeIds = (
  movies: Movie[],
  now: number = Date.now(),
): string[] =>
  movies.filter((movie) => isNewEpisode(movie, now)).map((movie) => movie.id);
