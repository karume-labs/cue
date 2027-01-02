import { useMemo } from "react";
import { useCreditsStore } from "@/features/credits/credits-store";
import type { CreditItem } from "@/features/credits/types";
import { useAppStore } from "@/features/shared/store/use-app-store";

const isLive = (item: CreditItem, now: number): boolean => {
  if (!item.enabled) return false;
  if (item.startDate !== undefined && now < item.startDate) return false;
  if (item.endDate !== undefined && now > item.endDate) return false;
  return true;
};

// The projects that may appear as cards in the browse grid. The local toggle
// turns them off with the rest of the credits.
export const useCreditProjects = (): CreditItem[] => {
  const enabled = useAppStore((state) => state.settings.creditsEnabled ?? true);
  const list = useCreditsStore((state) => state.list);
  const dismissed = useCreditsStore((state) => state.dismissed);
  return useMemo(() => {
    if (!enabled || !list.enabled) return [];
    const now = Date.now();
    return list.items
      .filter((item) => {
        if (!isLive(item, now)) return false;
        const until = dismissed[item.id];
        return !until || until <= now;
      })
      .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));
  }, [enabled, list, dismissed]);
};
