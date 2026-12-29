import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  DAILY_CAP,
  DISMISS_MS,
  dayKey,
  FIRST_DAY_MS,
} from "@/features/credits/caps";
import {
  BUNDLED_CREDITS,
  type CreditList,
  type CreditPlacement,
} from "@/features/credits/types";
import { storage } from "@/features/shared/store/storage";

// Local, per-device memory for the credit placements: the list in use, which
// items were dismissed, how many showed today, and which one showed last on
// each surface. No server knows any of this. The list is not persisted here;
// creditSource.ts keeps the saved JSON.

const zustandStorage: StateStorage = {
  setItem: (name, value) => storage.set(name, value),
  getItem: (name) => storage.getString(name) ?? null,
  removeItem: (name) => storage.remove(name),
};

export { DAILY_CAP, DISMISS_MS, dayKey, FIRST_DAY_MS };

interface CreditsState {
  /** The list in use: the saved copy, or the one in the APK. */
  list: CreditList;
  /** Item id -> the time it becomes visible again. */
  dismissed: Record<string, number>;
  /** The item shown on each surface in this session. One per surface. */
  shownThisSession: Partial<Record<CreditPlacement, string>>;
  /** The last item shown on each surface, so it does not repeat next time. */
  lastShown: Partial<Record<CreditPlacement, string>>;
  sessionId: string;
  dailyKey: string;
  dailyCount: number;
  /** First time the app ran with this feature, for the first-day rule. */
  firstSeenAt: number;
  setList: (list: CreditList) => void;
  markShown: (surface: CreditPlacement, id: string, now: number) => void;
  dismiss: (id: string, now: number) => void;
  resetDismissals: () => void;
  startSession: () => void;
  /** Debug builds: makes the caps allow a show now, for testing. */
  debugResetCaps: () => void;
}

export const useCreditsStore = create<CreditsState>()(
  persist(
    (set) => ({
      list: BUNDLED_CREDITS,
      dismissed: {},
      shownThisSession: {},
      lastShown: {},
      sessionId: "",
      dailyKey: dayKey(Date.now()),
      dailyCount: 0,
      firstSeenAt: 0,

      setList: (list) => set({ list }),

      startSession: () =>
        set((state) => ({
          sessionId: `${Date.now().toString(36)}${Math.random()
            .toString(36)
            .slice(2, 7)}`,
          shownThisSession: {},
          firstSeenAt: state.firstSeenAt || Date.now(),
        })),

      markShown: (surface, id, now) =>
        set((state) => {
          const key = dayKey(now);
          return {
            shownThisSession: { ...state.shownThisSession, [surface]: id },
            lastShown: { ...state.lastShown, [surface]: id },
            dailyKey: key,
            dailyCount: state.dailyKey === key ? state.dailyCount + 1 : 1,
          };
        }),

      dismiss: (id, now) =>
        set((state) => ({
          dismissed: { ...state.dismissed, [id]: now + DISMISS_MS },
        })),

      resetDismissals: () => set({ dismissed: {} }),

      debugResetCaps: () =>
        set({
          firstSeenAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
          dailyKey: dayKey(Date.now()),
          dailyCount: 0,
          shownThisSession: {},
          lastShown: {},
        }),
    }),
    {
      name: "credits-storage",
      storage: createJSONStorage(() => zustandStorage),
      // The list itself comes from creditSource.ts at startup.
      partialize: (state) => ({
        dismissed: state.dismissed,
        shownThisSession: state.shownThisSession,
        lastShown: state.lastShown,
        sessionId: state.sessionId,
        dailyKey: state.dailyKey,
        dailyCount: state.dailyCount,
        firstSeenAt: state.firstSeenAt,
      }),
    },
  ),
);
