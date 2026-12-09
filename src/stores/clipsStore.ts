import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// Clips the user made in the player. The list shows in the Highlights tab
// under "Clips"; the file itself stays in the gallery and app storage.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export interface Clip {
  id: string;
  title: string;
  season?: number;
  episode?: number;
  startSeconds: number;
  endSeconds: number;
  path: string;
  galleryUri?: string;
  createdAt: string;
}

interface ClipsState {
  clips: Clip[];
  addClip: (clip: Omit<Clip, "id" | "createdAt">) => void;
  removeClip: (id: string) => void;
}

export const useClipsStore = create<ClipsState>()(
  persist(
    (set) => ({
      clips: [],
      addClip: (clip) =>
        set((state) => ({
          clips: [
            {
              ...clip,
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              createdAt: new Date().toISOString(),
            },
            ...state.clips,
          ],
        })),
      removeClip: (id) =>
        set((state) => ({
          clips: state.clips.filter((clip) => clip.id !== id),
        })),
    }),
    { name: "clips-storage", storage: createJSONStorage(() => zustandStorage) },
  ),
);
