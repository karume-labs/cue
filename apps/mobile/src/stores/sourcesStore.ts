import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// Media the user brings in themselves: a video file or folder on this phone,
// or their own media server (Jellyfin, Plex, a plain HTTP folder). Nothing is
// shipped with the app; the user adds each source and can check it.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export type SourceKind = "file" | "server";

/** Result of the last check. `unchecked` means it has never been tried. */
export type SourceStatus = "unchecked" | "ok" | "needs-auth" | "error";

export interface MediaSource {
  id: string;
  name: string;
  kind: SourceKind;
  /** A file or folder URI, or the server base URL (https://…). */
  uri: string;
  username?: string;
  password?: string;
  addedAt: string;
  status: SourceStatus;
  /** Short message from the last check, shown under the row. */
  statusMessage?: string;
  checkedAt?: string;
}

interface SourcesState {
  sources: MediaSource[];
  addSource: (
    source: Omit<MediaSource, "id" | "addedAt" | "status">,
  ) => MediaSource;
  updateSource: (id: string, patch: Partial<Omit<MediaSource, "id">>) => void;
  removeSource: (id: string) => void;
  setStatus: (id: string, status: SourceStatus, statusMessage?: string) => void;
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const useSourcesStore = create<SourcesState>()(
  persist(
    (set) => ({
      sources: [],
      addSource: (source) => {
        const entry: MediaSource = {
          ...source,
          id: newId(),
          addedAt: new Date().toISOString(),
          status: "unchecked",
        };
        set((state) => ({ sources: [...state.sources, entry] }));
        return entry;
      },
      updateSource: (id, patch) =>
        set((state) => ({
          sources: state.sources.map((source) =>
            source.id === id ? { ...source, ...patch } : source,
          ),
        })),
      removeSource: (id) =>
        set((state) => ({
          sources: state.sources.filter((source) => source.id !== id),
        })),
      setStatus: (id, status, statusMessage) =>
        set((state) => ({
          sources: state.sources.map((source) =>
            source.id === id
              ? {
                  ...source,
                  status,
                  statusMessage,
                  checkedAt: new Date().toISOString(),
                }
              : source,
          ),
        })),
    }),
    {
      name: "sources-storage",
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
