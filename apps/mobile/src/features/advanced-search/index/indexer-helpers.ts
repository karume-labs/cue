import { Directory, File, Paths } from "expo-file-system";
import {
  buildNoteText,
  docForMovie,
  type TitleDoc,
} from "@/features/advanced-search/index/docs";
import { getCues } from "@/features/cues/cue-data";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { readCachedEpisodes } from "@/services/tmdb/cached-episodes";
import { cueCacheKey, readCue } from "@/services/tmdb/cue-cache";
import { useCategoriesStore } from "@/stores/categories-store";
import { useMomentsStore } from "@/stores/moments-store";
import type { Movie } from "@/types/movie";

export const MAX_CACHE_FILES = 400;

export const isMovie = (value: unknown): value is Movie => {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    row.id.includes(":") &&
    typeof row.title === "string" &&
    (row.mediaType === "movie" || row.mediaType === "tv")
  );
};

export const moviesIn = (
  value: unknown,
  depth = 0,
  found: Movie[] = [],
): Movie[] => {
  if (depth > 6 || found.length > 400) return found;
  if (Array.isArray(value)) {
    for (const item of value) moviesIn(item, depth + 1, found);
    return found;
  }
  if (typeof value !== "object" || value === null) return found;
  if (isMovie(value)) found.push(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    moviesIn(child, depth + 1, found);
  }
  return found;
};

export const cachedMovies = (): Movie[] => {
  try {
    const dir = new Directory(Paths.cache, "tmdb-cache");
    if (!dir.exists) return [];
    const files = dir
      .list()
      .filter((entry): entry is File => entry instanceof File)
      .slice(0, MAX_CACHE_FILES);
    const movies: Movie[] = [];
    for (const file of files) {
      try {
        const parsed = JSON.parse(file.textSync()) as { data?: unknown };
        moviesIn(parsed.data, 0, movies);
      } catch {
        // One bad file must not stop the scan.
      }
    }
    return movies;
  } catch (error) {
    console.warn("[advanced-search] cache scan failed", error);
    return [];
  }
};

export const collectTitleDocs = (): TitleDoc[] => {
  const docs = new Map<string, TitleDoc>();
  const episodesByShow = readCachedEpisodes();
  const add = (
    movie: Movie | undefined,
    extras: Parameters<typeof docForMovie>[1],
  ) => {
    if (!movie) return;
    const episodes =
      movie.mediaType === "tv" ? episodesByShow.get(movie.tmdbId) : undefined;
    const build = docForMovie(movie, { ...extras, episodes });
    const existing = docs.get(movie.id);
    if (existing) {
      if ((extras?.boost ?? 0) > existing.boost) {
        docs.set(movie.id, build);
      }
      return;
    }
    docs.set(movie.id, build);
  };

  // 1. The hand-picked shelf, with its aliases and its reason.
  for (const cue of getCues()) {
    const movie = readCue<Movie>(cueCacheKey(cue.type, cue.tmdbId));
    add(movie ?? undefined, {
      aliases: cue.aliases,
      franchise: cue.franchise,
      why: cue.why,
      boost: 0.004,
    });
  }

  // 2. What the user keeps, watches and downloaded.
  const store = useAppStore.getState();
  for (const movie of store.bookmarks) add(movie, { boost: 0.003 });
  for (const entry of Object.values(store.watchHistory)) {
    add(entry.movie, { boost: 0.002 });
  }
  for (const download of Object.values(store.downloads)) {
    add(download.movie, { boost: 0.001 });
  }

  // 3. Everything the app has already fetched.
  for (const movie of cachedMovies()) add(movie, { boost: 0 });

  return [...docs.values()];
};

export const collectNoteDocs = (): { id: string; text: string }[] => {
  const moments = useMomentsStore.getState().moments;
  const categories = useCategoriesStore.getState().categories;
  const nameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  return moments
    .filter((moment) => (moment.note ?? "").trim().length > 0)
    .map((moment) => ({
      id: `note:${moment.id}`,
      text: buildNoteText(
        moment.title,
        moment.note ?? "",
        moment.categoryId ? nameById.get(moment.categoryId) : undefined,
      ),
    }));
};
