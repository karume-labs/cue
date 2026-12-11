import { Directory, File, Paths } from "expo-file-system";
import { AppState } from "react-native";
import { isPlaybackActive } from "@/features/credits/activity";
import { getCues } from "@/features/cues/cueData";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { cueCacheKey, readCue } from "@/services/tmdb/cueCache";
import { useCategoriesStore } from "@/stores/categoriesStore";
import { useHighlightsStore } from "@/stores/highlightsStore";
import type { Movie } from "@/types/movie";
import { embedText } from "../model/embedder";
import { advancedSearchState, useAdvancedSearchStore } from "../state";
import { saveCatalog } from "./catalog";
import { buildNoteText, docForMovie, type TitleDoc } from "./docs";
import { openVectorIndex, savedIndexIds } from "./vectorStore";

// Builds the vector index from the titles the app already holds, in the order
// that matters: the hand-picked Cues first, then what the user keeps and
// watches, then everything that passed through the TMDB cache. It runs in small
// batches, saves as it goes, and stops for playback or a backgrounded app, so
// it never competes with the thing the user is doing.

const BATCH = 8;
const SAVE_EVERY = 24;
const MAX_CACHE_FILES = 400;

export interface IndexProgress {
  indexed: number;
  total: number;
  running: boolean;
}

let progress: IndexProgress = { indexed: 0, total: 0, running: false };
const listeners = new Set<(value: IndexProgress) => void>();

const publish = (next: Partial<IndexProgress>) => {
  progress = { ...progress, ...next };
  for (const listener of listeners) listener(progress);
};

export const subscribeIndexProgress = (
  listener: (value: IndexProgress) => void,
): (() => void) => {
  listeners.add(listener);
  listener(progress);
  return () => listeners.delete(listener);
};

export const indexProgress = (): IndexProgress => progress;

/** True when the indexer must stop for now. */
const shouldPause = (): boolean =>
  AppState.currentState !== "active" || isPlaybackActive();

const isMovie = (value: unknown): value is Movie => {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    row.id.includes(":") &&
    typeof row.title === "string" &&
    (row.mediaType === "movie" || row.mediaType === "tv")
  );
};

/** Every Movie-shaped object inside a cached TMDB response. */
const moviesIn = (value: unknown, depth = 0, found: Movie[] = []): Movie[] => {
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

/** Titles from the TMDB cache folder, which is what the app has already seen. */
const cachedMovies = (): Movie[] => {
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

/**
 * Every title worth embedding, best first. A title appears once, with the
 * strongest reason it is here.
 */
export const collectTitleDocs = (): TitleDoc[] => {
  const docs = new Map<string, TitleDoc>();
  const add = (
    movie: Movie | undefined,
    extras: Parameters<typeof docForMovie>[1],
  ) => {
    if (!movie) return;
    const existing = docs.get(movie.id);
    if (existing) {
      if ((extras?.boost ?? 0) > existing.boost) {
        docs.set(movie.id, docForMovie(movie, extras));
      }
      return;
    }
    docs.set(movie.id, docForMovie(movie, extras));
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

/** Highlight notes, as their own small corpus: "note:<id>". */
export const collectNoteDocs = (): { id: string; text: string }[] => {
  const highlights = useHighlightsStore.getState().highlights;
  const categories = useCategoriesStore.getState().categories;
  const nameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  return highlights
    .filter((highlight) => highlight.note.trim().length > 0)
    .map((highlight) => ({
      id: `note:${highlight.id}`,
      text: buildNoteText(
        highlight.title,
        highlight.note,
        highlight.categoryId ? nameById.get(highlight.categoryId) : undefined,
      ),
    }));
};

let running = false;

/**
 * Embeds what is missing. Safe to call often: it returns at once when the model
 * is not ready or a run is already going.
 */
export const startIndexing = async (): Promise<void> => {
  if (running) return;
  const state = advancedSearchState();
  if (state.status !== "READY" || state.sessionBroken) return;

  running = true;
  publish({ running: true });
  try {
    const index = openVectorIndex();
    const docs = collectTitleDocs();
    // The catalogue lets a semantic hit become a card, even for a title the
    // user never opened.
    saveCatalog(docs);
    const items = [
      ...docs.map((doc) => ({ id: doc.id, text: doc.text })),
      ...collectNoteDocs(),
    ];
    publish({ total: items.length, indexed: index.size });

    let sinceSave = 0;
    for (const doc of items) {
      if (shouldPause()) {
        console.info("[advanced-search] indexing paused");
        break;
      }
      if (index.has(doc.id)) continue;
      const vector = await embedText(doc.text);
      if (!vector) break;
      index.upsert(doc.id, vector);
      sinceSave += 1;
      if (sinceSave >= SAVE_EVERY) {
        index.save();
        sinceSave = 0;
        useAdvancedSearchStore.getState().setIndexedCount(index.size);
        publish({ indexed: index.size });
      }
      if (sinceSave % BATCH === 0) {
        // Let the UI breathe between batches.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    index.save();
    useAdvancedSearchStore.getState().setIndexedCount(index.size);
    publish({ indexed: index.size });
    console.info(
      `[advanced-search] indexed ${index.size} of ${items.length} documents`,
    );
  } catch (error) {
    console.warn("[advanced-search] indexing failed", error);
  } finally {
    running = false;
    publish({ running: false });
  }
};

/** Throws the vectors away and builds them again. */
export const rebuildIndex = async (): Promise<void> => {
  openVectorIndex().clear();
  useAdvancedSearchStore.getState().setIndexedCount(0);
  publish({ indexed: 0, total: 0 });
  await startIndexing();
};

/** How many titles the saved index holds. */
export const savedIndexCount = (): number => savedIndexIds().length;
