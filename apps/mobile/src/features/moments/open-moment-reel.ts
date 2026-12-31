import type { useMomentsFilters } from "@/features/moments/use-moments-filters";
import { router } from "@/lib/navigation";

// A tap plays the reel from that moment: full screen, one moment per page.
// The reel carries the filters, so its pages are the cards on screen.
export const openMomentReel = (
  id: string,
  filters: ReturnType<typeof useMomentsFilters>,
) => {
  router.push({
    pathname: "/reel",
    params: {
      start: id,
      q: filters.query.trim() || undefined,
      category: filters.filterCategory ?? undefined,
      liked: filters.likedOnly ? "1" : undefined,
      kind: filters.filterKind !== "all" ? filters.filterKind : undefined,
      origin: filters.filterOrigin !== "all" ? filters.filterOrigin : undefined,
    },
  });
};
