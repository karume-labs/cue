import { useCallback, useMemo, useState } from "react";
import {
  categoryNameOf,
  mergeCategories,
} from "@/features/moments/predefined-categories";
import type { ReelEntry } from "@/features/reels/types";
import { toast } from "@/features/shared/store/toast-store";
import { useCategoriesStore } from "@/stores/categories-store";
import { useMomentsStore } from "@/stores/moments-store";

// Bookmarking from the reel: the collections sheet picks one category for the
// page on screen, then closes. A shared moment must be added first.
export const useReelCollections = (pages: ReelEntry[]) => {
  const setCategory = useMomentsStore((store) => store.setCategory);
  const userCategories = useCategoriesStore((store) => store.categories);
  const categories = useMemo(
    () => mergeCategories(userCategories),
    [userCategories],
  );
  const [targetId, setTargetId] = useState<string | null>(null);
  const openCollections = useCallback((entry: ReelEntry) => {
    if (entry.id === "shared-moment") {
      toast("Add this moment to your moments before you bookmark it.", "info");
      return;
    }
    setTargetId(entry.id);
  }, []);
  const closeCollections = useCallback(() => setTargetId(null), []);
  const target = targetId
    ? pages.find((entry) => entry.id === targetId)
    : undefined;
  const selectCollection = useCallback(
    (categoryId: string | null) => {
      if (!targetId) return;
      setCategory(targetId, categoryId ?? undefined);
      const name = categoryNameOf(categoryId ?? undefined, categories);
      toast(
        name ? `Bookmarked in ${name}.` : "Bookmark removed.",
        name ? "success" : "info",
      );
      setTargetId(null);
    },
    [targetId, setCategory, categories],
  );
  return {
    collectionsOpen: targetId != null,
    collectionsSelectedId: target?.categoryId,
    openCollections,
    closeCollections,
    selectCollection,
  };
};
