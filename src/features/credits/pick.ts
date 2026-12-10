import { DAILY_CAP, dayKey, FIRST_DAY_MS } from "./caps";
import type { CreditItem, CreditList, CreditPlacement } from "./types";

// The quiet-moment rule as one pure function: no store, no React, so it can be
// reasoned about and tested on its own. gate.ts is the only caller.

export interface CreditGateState {
  /** The local toggle in Settings. */
  enabled: boolean;
  list: CreditList;
  dismissed: Record<string, number>;
  shownThisSession: Partial<Record<CreditPlacement, string>>;
  lastShown: Partial<Record<CreditPlacement, string>>;
  dailyKey: string;
  dailyCount: number;
  firstSeenAt: number;
  now: number;
}

const isScheduled = (item: CreditItem, now: number): boolean => {
  if (item.startDate !== undefined && now < item.startDate) return false;
  if (item.endDate !== undefined && now > item.endDate) return false;
  return true;
};

/** The item to show on this surface now, or `null` when nothing may show. */
// Dev only: says why nothing showed, so a device test can tell one rule from
// another. Never runs in a release build.
const blocked = (why: string, surface: CreditPlacement): null => {
  if (__DEV__) console.info(`[credits] blocked ${why} on ${surface}`);
  return null;
};

export const pickCredit = (
  surface: CreditPlacement,
  state: CreditGateState,
): CreditItem | null => {
  if (!state.enabled || !state.list.enabled) return blocked("off", surface);
  // First day: the user is still finding their way around.
  if (!state.firstSeenAt || state.now - state.firstSeenAt < FIRST_DAY_MS) {
    return blocked("first day", surface);
  }
  if (state.shownThisSession[surface]) return blocked("surface used", surface);
  const today = dayKey(state.now);
  const usedToday = state.dailyKey === today ? state.dailyCount : 0;
  if (usedToday >= DAILY_CAP) return blocked("daily cap", surface);

  const candidates = state.list.items.filter((item) => {
    if (!item.enabled) return false;
    if (!item.placements.includes(surface)) return false;
    const until = state.dismissed[item.id];
    if (until && until > state.now) return false;
    return isScheduled(item, state.now);
  });
  if (candidates.length === 0) return blocked("no item", surface);

  const last = state.lastShown[surface];
  // Highest priority first; on a tie, the item that did not show last time,
  // then the id, so the order is the same on every device.
  return [...candidates].sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    if (a.id === last && b.id !== last) return 1;
    if (b.id === last && a.id !== last) return -1;
    return a.id.localeCompare(b.id);
  })[0];
};
