import { toast } from "@/features/shared/store/toast-store";

// The last page of a reel gives one light haptic and a short toast, so the
// user knows the reel has ended. A one-page reel does not announce an end.
export const announceReelEnd = (
  pageCount: number,
  nextIndex: number,
  haptic: () => void,
) => {
  if (pageCount <= 1 || nextIndex !== pageCount - 1) return;
  haptic();
  toast("You reached the end of the reel.", "info");
};
