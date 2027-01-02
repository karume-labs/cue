import { SHOW_ALL_MOMENTS_HREF } from "@/features/reels/reel-filters";
import { router } from "@/lib/navigation";

// Leaving the empty filtered reel stops its streams, then opens the full reel
// with every filter cleared, or Home when there are no moments at all.
export const showAllMoments = (
  hasMoments: boolean,
  stopAll: () => void,
): void => {
  stopAll();
  router.replace(
    hasMoments ? (SHOW_ALL_MOMENTS_HREF as never) : "/(tabs)/discover",
  );
};
