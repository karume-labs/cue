import type { Movie } from "@/types/movie";

// What gets embedded for one title, and what never does.
//
// Only the story goes in: the names a title answers to, the tagline, the
// overview, the genres and the franchise. Episode titles, actor names and the
// user's category names stay out on purpose. They are not what a person
// describes when they say "funny cop show", and embedding them would make the
// model answer with noise.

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

/** The text for a highlight note, which is its own small corpus. */
export const buildNoteText = (
  title: string,
  note: string,
  category?: string,
): string =>
  clean([title, note, category].filter(Boolean).join(". ")).slice(0, 400);
