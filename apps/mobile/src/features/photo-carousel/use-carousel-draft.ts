import { toast } from "@/features/shared/store/toast-store";
import {
  discardCarouselDraft,
  finishCarouselDraft,
  useCarouselDraftStore,
} from "@/stores/carousel-draft-store";

export const useCarouselDraft = () => {
  const draft = useCarouselDraftStore((state) => state.draft);
  const count = draft?.shots.length ?? 0;

  const finish = () => {
    const total = useCarouselDraftStore.getState().draft?.shots.length ?? 0;
    const moment = finishCarouselDraft();
    if (!moment) return;
    toast(
      total > 1
        ? `Carousel saved with ${total} photos.`
        : "Photo saved to Moments.",
      "success",
    );
  };

  const discard = () => {
    discardCarouselDraft();
    toast("Carousel discarded.", "info");
  };

  return { draft, count, finish, discard };
};
