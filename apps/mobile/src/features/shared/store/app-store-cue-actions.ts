import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";

export const createAppStoreCueActions = (
  set: AppStoreSet,
): Pick<
  AppState,
  "hideCue" | "unhideCue" | "resetHiddenCues" | "resetCuesPreferences"
> => ({
  hideCue: (key) =>
    set((state) => ({
      hiddenCues: state.hiddenCues.includes(key)
        ? state.hiddenCues
        : [...state.hiddenCues, key],
    })),

  unhideCue: (key) =>
    set((state) => ({
      hiddenCues: state.hiddenCues.filter((k) => k !== key),
    })),

  resetHiddenCues: () => set({ hiddenCues: [] }),

  resetCuesPreferences: (at = Date.now()) =>
    set((state) => ({
      hiddenCues: [],
      lastCuesResetAt: at,
      settings: { ...state.settings, cuesLevel: "heavy" },
    })),
});
