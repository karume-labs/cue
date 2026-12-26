import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// Clips the user made in the player: a moment with a range, a note and a
// category, and a short video cut out of the source when one was exported.
// The list shows in the Clips tab; the file itself stays in the gallery and
// app storage.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export interface Clip {
  id: string;
  /** The media this clip came from, so the seek bar can find it by id. */
  mediaId: string;
  mediaType?: "movie" | "tv";
  tmdbId?: number;
  title: string;
  season?: number;
  episode?: number;
  startSeconds: number;
  endSeconds: number;
  /**
   * The cut video. Empty in two different cases: the moment was saved
   * without asking for a file, or the cut ran and failed. `exported` tells
   * them apart.
   */
  path: string;
  /** Set when a video file was asked for: an empty path then means it failed. */
  exported?: boolean;
  /** "photo" for a saved frame; older clips have no kind and are videos. */
  kind?: "video" | "photo";
  /** "shared" for a clip added from someone else's link. Missing means mine. */
  origin?: "mine" | "shared";
  galleryUri?: string;
  /** A still picked from inside the clip, for the card. */
  frameUri?: string;
  frameAt?: number;
  createdAt: string;
  /** What the user wrote about the moment, if anything. */
  note?: string;
  /** Category id, or missing when the clip has none. */
  categoryId?: string;
  /** Set when the clip is liked, so the reel can show only liked clips. */
  liked?: boolean;
  likedAt?: string;
  /**
   * Enough of the player route to play the moment from its source, which is
   * what a clip without a file of its own falls back to.
   */
  mode?: string;
  magnet?: string;
  hash?: string;
  downloadId?: string;
  fileIndex?: number;
}

interface ClipsState {
  clips: Clip[];
  addClip: (clip: Omit<Clip, "id" | "createdAt">) => Clip;
  removeClip: (id: string) => void;
  setFrame: (id: string, frameUri: string, frameAt: number) => void;
  /** Fills in the file path once the cut finishes. */
  setPath: (id: string, path: string, galleryUri?: string) => void;
  setCategory: (id: string, categoryId?: string) => void;
  setLiked: (id: string, liked: boolean) => void;
  /** Changes the marked range or note without cutting a new file. */
  updateClip: (
    id: string,
    patch: Partial<Pick<Clip, "startSeconds" | "endSeconds" | "note">>,
  ) => void;
}

export const useClipsStore = create<ClipsState>()(
  persist(
    (set) => ({
      clips: [],
      addClip: (clip) => {
        const entry: Clip = {
          ...clip,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ clips: [entry, ...state.clips] }));
        return entry;
      },
      removeClip: (id) =>
        set((state) => ({
          clips: state.clips.filter((clip) => clip.id !== id),
        })),
      setFrame: (id, frameUri, frameAt) =>
        set((state) => ({
          clips: state.clips.map((clip) =>
            clip.id === id ? { ...clip, frameUri, frameAt } : clip,
          ),
        })),
      setPath: (id, path, galleryUri) =>
        set((state) => ({
          clips: state.clips.map((clip) =>
            clip.id === id ? { ...clip, path, galleryUri } : clip,
          ),
        })),
      setCategory: (id, categoryId) =>
        set((state) => ({
          clips: state.clips.map((clip) =>
            clip.id === id ? { ...clip, categoryId } : clip,
          ),
        })),
      updateClip: (id, patch) =>
        set((state) => ({
          clips: state.clips.map((clip) =>
            clip.id === id ? { ...clip, ...patch } : clip,
          ),
        })),
      setLiked: (id, liked) =>
        set((state) => ({
          clips: state.clips.map((clip) =>
            clip.id === id
              ? {
                  ...clip,
                  liked,
                  likedAt: liked ? new Date().toISOString() : undefined,
                }
              : clip,
          ),
        })),
    }),
    {
      name: "clips-storage",
      storage: createJSONStorage(() => zustandStorage),
      // Clips saved before the media id was stored cannot be matched to an
      // episode any more; they keep their place in the Clips tab.
      version: 2,
      migrate: (persisted) => {
        const state = persisted as { clips?: Partial<Clip>[] } | undefined;
        return {
          ...(state ?? {}),
          clips: (state?.clips ?? []).map((clip) => ({
            ...clip,
            mediaId: clip.mediaId ?? "",
            // Everything before version 2 came out of the export button.
            exported: clip.exported ?? true,
          })),
        } as ClipsState;
      },
    },
  ),
);
