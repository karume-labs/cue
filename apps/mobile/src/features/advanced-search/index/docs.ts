import type { Movie } from "@/types/movie";

// What gets embedded for one title.
//
// The story goes in: the names a title answers to, the tagline, the overview,
// the genres, the keywords, the franchise and the episode titles with their
// short descriptions. That lets search find a show by its episodes too.

export interface TitleDoc {
  id: string;
  movie: Movie;
  /** The text handed to the model. */
  text: string;
  /** Higher wins a tie: a Cue, a bookmark, a download. */
  boost: number;
}

export interface DocExtras {
  aliases?: string[];
  franchise?: string;
  /** The one-line reason a Cue gives for the pick. */
  why?: string;
  boost?: number;
  keywords?: string[];
  episodes?: { name: string; overview?: string }[];
}

const MAX_TEXT = 900;

const clean = (value: string | undefined | null): string =>
  (value ?? "").replace(/\s+/g, " ").trim();

/**
 * The text for one title. Short and factual: the model was trained on
 * sentences, so a list of phrases reads better than a paragraph of markup.
 */
export const buildDocText = (movie: Movie, extras: DocExtras = {}): string => {
  const parts = [
    movie.title,
    movie.title_english && movie.title_english !== movie.title
      ? movie.title_english
      : "",
    ...(extras.aliases ?? []),
    extras.franchise ? `${extras.franchise} franchise` : "",
    extras.why ?? "",
    movie.year ? String(movie.year) : "",
    ...(movie.genres ?? []),
    ...(movie.keywords ?? []),
    ...(extras.keywords ?? []),
    ...(extras.episodes ?? []).flatMap((episode) => [
      episode.name,
      clean(episode.overview),
    ]),
    clean(movie.summary),
    clean(movie.description_full),
  ].filter(Boolean);
  return parts.join(". ").slice(0, MAX_TEXT);
};

export const docForMovie = (
  movie: Movie,
  extras: DocExtras = {},
): TitleDoc => ({
  id: movie.id,
  movie,
  text: buildDocText(movie, extras),
  boost: extras.boost ?? 0,
});

/** The text for a moment's note, which is its own small corpus. */
export const buildNoteText = (
  title: string,
  note: string,
  category?: string,
): string =>
  clean([title, note, category].filter(Boolean).join(". ")).slice(0, 400);
