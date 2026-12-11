import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// Highlights are saved moments in a video: an episode (or film), a time range
// and a short note. They live in their own persisted store so the Highlights
// tab can list them without loading the whole watch history.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export interface Highlight {
  id: string;
  mediaId: string;
  mediaType: "movie" | "tv";
  tmdbId: number;
  title: string;
  season?: number;
  episode?: number;
  timeSeconds: number;
  /** End of the range. Missing on highlights saved before ranges existed. */
  endSeconds?: number;
  note: string;
  createdAt: string;
  /** Category id, or missing when the moment has none. */
  categoryId?: string;
  /** Set when the moment is liked, so the reel can show only liked moments. */
  liked?: boolean;
  likedAt?: string;
  /** A still picked from inside the range, for the card. */
  frameUri?: string;
  frameAt?: number;
  /** Enough of the player route to jump back to the exact moment. */
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
}

export interface NewHighlight {
  mediaId: string;
  mediaType: "movie" | "tv";
  tmdbId: number;
  title: string;
  season?: number;
  episode?: number;
  timeSeconds: number;
  endSeconds?: number;
  note: string;
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
}

interface HighlightsState {
  highlights: Highlight[];
  addHighlight: (highlight: NewHighlight) => Highlight;
  updateNote: (id: string, note: string) => void;
  setCategory: (id: string, categoryId?: string) => void;
  setLiked: (id: string, liked: boolean) => void;
  removeHighlight: (id: string) => void;
  setFrame: (id: string, frameUri: string, frameAt: number) => void;
}

export const useHighlightsStore = create<HighlightsState>()(
  persist(
    (set) => ({
      highlights: [],
      addHighlight: (highlight) => {
        const entry: Highlight = {
          ...highlight,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ highlights: [entry, ...state.highlights] }));
        return entry;
      },
      updateNote: (id, note) =>
        set((state) => ({
          highlights: state.highlights.map((item) =>
            item.id === id ? { ...item, note } : item,
          ),
        })),
      setCategory: (id, categoryId) =>
        set((state) => ({
          highlights: state.highlights.map((item) =>
            item.id === id ? { ...item, categoryId } : item,
          ),
        })),
      setLiked: (id, liked) =>
        set((state) => ({
          highlights: state.highlights.map((item) =>
            item.id === id
              ? {
                  ...item,
                  liked,
                  likedAt: liked ? new Date().toISOString() : undefined,
                }
              : item,
          ),
        })),
      removeHighlight: (id) =>
        set((state) => ({
          highlights: state.highlights.filter((item) => item.id !== id),
        })),
      setFrame: (id, frameUri, frameAt) =>
        set((state) => ({
          highlights: state.highlights.map((item) =>
            item.id === id ? { ...item, frameUri, frameAt } : item,
          ),
        })),
    }),
    {
      name: "highlights-storage",
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
