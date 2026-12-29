import { AppState } from "react-native";
import { saveCatalog } from "@/features/advanced-search/index/catalog";
import {
  collectNoteDocs,
  collectTitleDocs,
} from "@/features/advanced-search/index/indexer-helpers";
import {
  openVectorIndex,
  savedIndexIds,
} from "@/features/advanced-search/index/vector-store";
import { embedText } from "@/features/advanced-search/model/embedder";
import {
  advancedSearchState,
  useAdvancedSearchStore,
} from "@/features/advanced-search/state";
import { isPlaybackActive } from "@/features/credits/activity";

export { collectNoteDocs, collectTitleDocs };

// Builds the vector index from the titles the app already holds, in the order
// that matters: the hand-picked Cues first, then what the user keeps and
// watches, then everything that passed through the TMDB cache. It runs in small
// batches, saves as it goes, and stops for playback or a backgrounded app, so
// it never competes with the thing the user is doing.

const BATCH = 8;
const SAVE_EVERY = 24;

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
