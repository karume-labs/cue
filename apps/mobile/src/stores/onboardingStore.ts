import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { TIPS } from "@/features/onboarding/tips";
import { storage } from "@/features/shared/store/storage";

const zustandStorage: StateStorage = {
  setItem: (name, value) => {
    return storage.set(name, value);
  },
  getItem: (name) => {
    const value = storage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return storage.remove(name);
  },
};

const ONBOARDED_KEY = "isOnboarded";

// Backfill the dedicated flag for users who finished onboarding before it
// existed (the flag lives in the persisted zustand JSON in that case).
if (storage.getBoolean(ONBOARDED_KEY) === undefined) {
  try {
    const raw = storage.getString("onboarding-storage");
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.state?.hasSeenOnboarding) {
      storage.set(ONBOARDED_KEY, true);
    }
  } catch {
    // Corrupt store - treat as not onboarded.
  }
}

// Synchronous MMKV read so startup routing can decide the initial screen
// without waiting for zustand hydration.
export const isOnboarded = (): boolean =>
  storage.getBoolean(ONBOARDED_KEY) ?? false;

export interface OnboardingState {
  hasSeenOnboarding: boolean;
  /**
   * Tips the user has already seen. Each tip shows once, on its own screen,
   * the first time the user gets there.
   */
  seenTips: string[];
  /** The switch in Settings. Off means no tips at all. */
  tipsEnabled: boolean;
  preferences: string[];
  completeOnboarding: (preferences: string[]) => void;
  resetOnboarding: () => void;
  markTipSeen: (id: string) => void;
  /** "Turn off tips" on a note: every tip is treated as seen. */
  markAllTipsSeen: () => void;
  /**
   * The Settings switch. Turning it back on brings back only the tips the user
   * has not seen yet: a tip that was seen stays gone.
   */
  setTipsEnabled: (enabled: boolean) => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasSeenOnboarding: isOnboarded(),
      seenTips: [],
      tipsEnabled: true,
      preferences: [],
      completeOnboarding: (preferences: string[]) => {
        storage.set(ONBOARDED_KEY, true);
        return set(() => ({ hasSeenOnboarding: true, preferences }));
      },
      resetOnboarding: () => {
        storage.set(ONBOARDED_KEY, false);
        return set(() => ({ hasSeenOnboarding: false, preferences: [] }));
      },
      markTipSeen: (id: string) =>
        set((state) =>
          state.seenTips.includes(id)
            ? state
            : { seenTips: [...state.seenTips, id] },
        ),
      markAllTipsSeen: () =>
        set({ seenTips: Object.keys(TIPS), tipsEnabled: false }),
      // The seen list stays as it is: a tip shows once, and the switch is not
      // a way to make the user read the same notes again.
      setTipsEnabled: (enabled: boolean) => set({ tipsEnabled: enabled }),
    }),
    {
      name: "onboarding-storage",
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
