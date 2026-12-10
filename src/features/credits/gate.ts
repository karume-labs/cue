import { useEffect, useState } from "react";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { useCreditsStore } from "./creditsStore";
import { type CreditGateState, pickCredit } from "./pick";
import type { CreditItem, CreditPlacement } from "./types";

// The one gate every surface asks. `pick.ts` holds the rule; this file only
// wires it to the stores and marks the show.

export type { CreditGateState } from "./pick";
export { pickCredit } from "./pick";

export interface SurfaceCredit {
  item: CreditItem | null;
  dismiss: () => void;
}

/**
 * Asks the gate for this surface. `active` is true only at a real rest moment
 * (the screen is idle, the video is paused and untouched). The moment the
 * surface stops being at rest the credit is withdrawn at once.
 */
export const useCredit = (
  surface: CreditPlacement,
  active: boolean = true,
): SurfaceCredit => {
  const enabled = useAppStore((state) => state.settings.creditsEnabled ?? true);
  const list = useCreditsStore((state) => state.list);
  const dismissed = useCreditsStore((state) => state.dismissed);
  const shownThisSession = useCreditsStore((state) => state.shownThisSession);
  const lastShown = useCreditsStore((state) => state.lastShown);
  const dailyKey = useCreditsStore((state) => state.dailyKey);
  const dailyCount = useCreditsStore((state) => state.dailyCount);
  const firstSeenAt = useCreditsStore((state) => state.firstSeenAt);
  const markShown = useCreditsStore((state) => state.markShown);
  const dismissItem = useCreditsStore((state) => state.dismiss);

  const [item, setItem] = useState<CreditItem | null>(null);

  useEffect(() => {
    if (!active || !enabled) {
      setItem(null);
      return;
    }
    const now = Date.now();
    const state: CreditGateState = {
      enabled,
      list,
      dismissed,
      shownThisSession,
      lastShown,
      dailyKey,
      dailyCount,
      firstSeenAt,
      now,
    };
    const picked = pickCredit(surface, state);
    if (picked) {
      markShown(surface, picked.id, now);
      console.info(`[credits] show ${picked.id} on ${surface}`);
    }
    setItem(picked);
  }, [
    active,
    enabled,
    list,
    dismissed,
    shownThisSession,
    lastShown,
    dailyKey,
    dailyCount,
    firstSeenAt,
    surface,
    markShown,
  ]);

  return {
    item,
    dismiss: () => {
      if (!item) return;
      dismissItem(item.id, Date.now());
      console.info(`[credits] dismiss ${item.id} for 30 days`);
      setItem(null);
    },
  };
};
