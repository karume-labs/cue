import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { storage } from "@/features/shared/store/storage";

// The one place the app reads whether Advanced search is on. Every search bar
// asks this store, so turning the feature off changes every bar at once, with
// no restart.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export type AdvancedSearchStatus =
  | "NOT_ASKED"
  | "OPTED_OUT"
  | "DOWNLOADING"
  | "READY"
  | "DOWNLOAD_FAILED"
  | "DISABLED";

export interface AdvancedSearchState {
  status: AdvancedSearchStatus;
  /** 0 to 1, the whole model (both files). */
  progress: number;
  bytes: number;
  totalBytes: number;
  /** When the numbers above were last written, so a stale bar is visible. */
  updatedAt: number;
  modelVersion: string;
  lastError?: string;
  /** Titles with a vector in the index. */
  indexedCount: number;
  /** The one-time offer for users who finished onboarding before this existed. */
  offerShownAt?: string;
  /** True after "Not now" on the offer, so it is never shown again unasked. */
  offerDismissed: boolean;
  /** Set when the model could not be loaded this session; cleared on restart. */
  sessionBroken?: boolean;

  setStatus: (status: AdvancedSearchStatus) => void;
  setProgress: (bytes: number, totalBytes: number) => void;
  setError: (message?: string) => void;
  setIndexedCount: (count: number) => void;
  markOfferShown: () => void;
  dismissOffer: () => void;
  setSessionBroken: (broken: boolean) => void;
  reset: () => void;
}

const INITIAL = {
  status: "NOT_ASKED" as AdvancedSearchStatus,
  progress: 0,
  bytes: 0,
  totalBytes: 0,
  updatedAt: 0,
  modelVersion: "",
  lastError: undefined,
  indexedCount: 0,
  offerShownAt: undefined,
  offerDismissed: false,
  sessionBroken: false,
};

export const useAdvancedSearchStore = create<AdvancedSearchState>()(
  persist(
    (set) => ({
      ...INITIAL,
      setStatus: (status) =>
        set((state) => ({
          status,
          updatedAt: Date.now(),
          // A finished or abandoned transfer has no live numbers.
          progress:
            status === "READY"
              ? 1
              : status === "DOWNLOADING"
                ? state.progress
                : 0,
          lastError: status === "DOWNLOAD_FAILED" ? state.lastError : undefined,
        })),
      setProgress: (bytes, totalBytes) =>
        set({
          bytes,
          totalBytes,
          progress: totalBytes > 0 ? Math.min(1, bytes / totalBytes) : 0,
          updatedAt: Date.now(),
        }),
      setError: (message) =>
        set({
          lastError: message,
          status: "DOWNLOAD_FAILED",
          updatedAt: Date.now(),
        }),
      setIndexedCount: (count) => set({ indexedCount: count }),
      markOfferShown: () => set({ offerShownAt: new Date().toISOString() }),
      dismissOffer: () =>
        set({ offerDismissed: true, offerShownAt: new Date().toISOString() }),
      setSessionBroken: (broken) => set({ sessionBroken: broken }),
      reset: () => set({ ...INITIAL }),
    }),
    {
      name: "advanced-search-storage",
      storage: createJSONStorage(() => zustandStorage),
      // The session flag must not survive a restart: a new launch tries the
      // model again.
      partialize: (state) => ({
        status: state.status,
        progress: state.progress,
        bytes: state.bytes,
        totalBytes: state.totalBytes,
        updatedAt: state.updatedAt,
        modelVersion: state.modelVersion,
        lastError: state.lastError,
        indexedCount: state.indexedCount,
        offerShownAt: state.offerShownAt,
        offerDismissed: state.offerDismissed,
      }),
    },
  ),
);

/** Read the state without a hook, for code that runs outside React. */
export const advancedSearchState = () => useAdvancedSearchStore.getState();

/** True when semantic matching may be used right now. */
export const isAdvancedSearchReady = (): boolean => {
  const state = useAdvancedSearchStore.getState();
  return state.status === "READY" && !state.sessionBroken;
};
