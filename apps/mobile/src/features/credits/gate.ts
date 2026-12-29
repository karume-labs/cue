import { useEffect, useRef, useState } from "react";
import { useCreditsStore } from "@/features/credits/credits-store";
import { type CreditGateState, pickCredit } from "@/features/credits/pick";
import type { CreditItem, CreditPlacement } from "@/features/credits/types";
import { useAppStore } from "@/features/shared/store/use-app-store";

// The one gate every surface asks. `pick.ts` holds the rule; this file only
// wires it to the stores and marks the show.

export type { CreditGateState } from "@/features/credits/pick";
export { pickCredit } from "@/features/credits/pick";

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
  // The show itself changes the caps, which re-runs this effect. Without this
  // ref the second run would pick nothing and wipe the credit that just showed.
  const showingRef = useRef<string | null>(null);

  useEffect(() => {
    if (!active || !enabled) {
      showingRef.current = null;
      setItem(null);
      return;
    }
    if (showingRef.current) return;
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
      showingRef.current = picked.id;
      markShown(surface, picked.id, now);
    } else if (__DEV__) {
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
      setItem(null);
    },
  };
};
