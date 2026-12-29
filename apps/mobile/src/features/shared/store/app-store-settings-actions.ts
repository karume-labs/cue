import type { AppStoreSet } from "@/features/shared/store/app-store-set";
import type { AppState } from "@/features/shared/store/types";

export const createAppStoreSettingsActions = (
  set: AppStoreSet,
): Pick<AppState, "updateSettings" | "updateSubtitlePrefs"> => ({
  updateSettings: (settings) =>
    set((state) => ({
      settings: { ...state.settings, ...settings },
    })),

  updateSubtitlePrefs: (prefs) =>
    set((state) => ({
      settings: {
        ...state.settings,
        subtitlePrefs: { ...state.settings.subtitlePrefs, ...prefs },
      },
    })),
});
