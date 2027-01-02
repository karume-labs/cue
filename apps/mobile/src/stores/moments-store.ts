import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { momentPhotosOf } from "@/features/moments/moment-photo-uris";
import { storage } from "@/features/shared/store/storage";
import { deleteMomentFile } from "@/services/moments/moment-service";

import { Moment, type MomentsState } from "@/stores/moments-store-helpers";

export { Moment };

// Moments the user made in the player: a moment with a range, a note and a
// category, and a short video cut out of the source when one was exported.
// The list shows in the Moments tab; the file itself stays in the gallery and
// app storage.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  // Read the old key once so moments saved before the rename stay.
  getItem: (name) =>
    storage.getString(name) ??
    (name === "moments-storage"
      ? (storage.getString("clips-storage") ?? null)
      : null),
  removeItem: (name) => storage.remove(name),
};

export const useMomentsStore = create<MomentsState>()(
  persist(
    (set, get) => ({
      moments: [],
      addMoment: (moment) => {
        const entry: Moment = {
          ...moment,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ moments: [entry, ...state.moments] }));
        return entry;
      },
      removeMoment: (id) => {
        const target = get().moments.find((moment) => moment.id === id);
        const moments = get().moments.filter((moment) => moment.id !== id);
        set({ moments });
        // Remove the Cue moment or photo file and its still too, unless another
        // moment still points at either file.
        const paths = new Set<string>();
        if (target) {
          for (const photo of momentPhotosOf(target)) paths.add(photo.path);
        }
        if (target?.frameUri) paths.add(target.frameUri);
        for (const path of paths) {
          if (
            !moments.some(
              (moment) => moment.path === path || moment.frameUri === path,
            )
          ) {
            deleteMomentFile(path);
          }
        }
      },
      setFrame: (id, frameUri, frameAt) =>
        set((state) => {
          const target = state.moments.find((moment) => moment.id === id);
          const moments = state.moments.map((moment) =>
            moment.id === id ? { ...moment, frameUri, frameAt } : moment,
          );
          const oldFrame = target?.frameUri;
          if (
            oldFrame &&
            oldFrame !== frameUri &&
            !moments.some(
              (moment) =>
                moment.path === oldFrame || moment.frameUri === oldFrame,
            )
          ) {
            deleteMomentFile(oldFrame);
          }
          return { moments };
        }),
      setPath: (id, path, galleryUri) =>
        set((state) => ({
          moments: state.moments.map((moment) =>
            moment.id === id ? { ...moment, path, galleryUri } : moment,
          ),
        })),
      setCategory: (id, categoryId) =>
        set((state) => ({
          moments: state.moments.map((moment) =>
            moment.id === id ? { ...moment, categoryId } : moment,
          ),
        })),
      updateMoment: (id, patch) =>
        set((state) => ({
          moments: state.moments.map((moment) =>
            moment.id === id ? { ...moment, ...patch } : moment,
          ),
        })),
      setLiked: (id, liked) =>
        set((state) => ({
          moments: state.moments.map((moment) =>
            moment.id === id
              ? {
                  ...moment,
                  liked,
                  likedAt: liked ? new Date().toISOString() : undefined,
                }
              : moment,
          ),
        })),
      incrementRewatch: (id) =>
        set((state) => ({
          moments: state.moments.map((moment) =>
            moment.id === id
              ? { ...moment, rewatchCount: (moment.rewatchCount ?? 0) + 1 }
              : moment,
          ),
        })),
    }),
    {
      name: "moments-storage",
      storage: createJSONStorage(() => zustandStorage),
      // Moments saved before the media id was stored cannot be matched to an
      // episode any more; they keep their place in the Moments tab.
      version: 3,
      migrate: (persisted) => {
        const state = persisted as
          | { moments?: Partial<Moment>[]; clips?: Partial<Moment>[] }
          | undefined;
        const rest = { ...(state ?? {}) };
        delete rest.clips;
        const saved = state?.moments ?? state?.clips ?? [];
        return {
          ...rest,
          moments: saved.map((moment) => ({
            ...moment,
            mediaId: moment.mediaId ?? "",
            // Everything before version 2 came out of the export button.
            exported: moment.exported ?? true,
          })),
        } as MomentsState;
      },
    },
  ),
);
