import { useMemo, useState } from "react";
import {
  type SearchDoc,
  useAdvancedSearch,
} from "@/features/advanced-search/use-advanced-search";
import type {
  MomentKindFilter,
  MomentOriginFilter,
} from "@/features/moments/components/MomentsFilterButton";
import type { MomentsFilterValues } from "@/features/moments/components/MomentsToolbar";
import { groupByMedia } from "@/features/moments/group-by-media";
import { mergeCategories } from "@/features/moments/predefined-categories";
import { normalizeQuery } from "@/features/search/engine";
import { useCategoriesStore } from "@/stores/categories-store";
import { useMomentsStore } from "@/stores/moments-store";

export const useMomentsFilters = () => {
  const moments = useMomentsStore((store) => store.moments);
  const userCategories = useCategoriesStore((store) => store.categories);
  const categories = useMemo(
    () => mergeCategories(userCategories),
    [userCategories],
  );
  // Filter by category, and tag an item from its card.
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  // Text search over the title, the note and the category name.
  const [query, setQuery] = useState("");
  // Only the moments the user liked, which is how a small set of favourites
  // is kept without a second list.
  const [likedOnly, setLikedOnly] = useState(false);
  // Videos only, photos only, or both.
  const [filterKind, setFilterKind] = useState<MomentKindFilter>("all");
  // Moments the user made, or moments added from a shared link.
  const [filterOrigin, setFilterOrigin] = useState<MomentOriginFilter>("all");
  const searchText = normalizeQuery(query);

  // Map, so the filter does not depend on a function that changes every render.
  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const categoryName = (id?: string) =>
    id ? categoryNameById.get(id) : undefined;

  // A card matches when its title, note or category contains the words typed,
  // so "bunny" and "meadow" find the same moment. Both filters run together.
  const visibleMoments = useMemo(
    () =>
      moments.filter((item) => {
        if (filterCategory && item.categoryId !== filterCategory) return false;
        if (likedOnly && !item.liked) return false;
        if (filterKind === "photo" && item.kind !== "photo") return false;
        if (filterKind === "video" && item.kind === "photo") return false;
        if (filterOrigin === "shared" && item.origin !== "shared") return false;
        if (filterOrigin === "mine" && item.origin === "shared") return false;
        if (!searchText) return true;
        const text = [
          item.title,
          item.note ?? "",
          (item.categoryId && categoryNameById.get(item.categoryId)) || "",
        ].join(" ");
        return normalizeQuery(text).includes(searchText);
      }),
    [
      moments,
      filterCategory,
      filterKind,
      filterOrigin,
      likedOnly,
      searchText,
      categoryNameById,
    ],
  );

  // Notes are their own corpus: a note is a sentence the user wrote, so it is
  // matched by meaning as well as by word.
  const noteDocs = useMemo<SearchDoc[]>(
    () =>
      moments
        .filter((item) => (item.note ?? "").trim().length > 0)
        .map((item) => ({
          id: `note:${item.id}`,
          names: [item.title],
          text: [
            item.note ?? "",
            (item.categoryId && categoryNameById.get(item.categoryId)) || "",
          ]
            .filter(Boolean)
            .join(" "),
        })),
    [moments, categoryNameById],
  );
  const advanced = useAdvancedSearch({ query, docs: noteDocs });

  // The engine's order wins when it has one, so a note found by meaning sits
  // where it belongs instead of at the end.
  const orderedMoments = useMemo(() => {
    if (!searchText || advanced.ids.length === 0) return visibleMoments;
    const order = new Map(
      advanced.ids.map((id, index) => [id.replace(/^note:/, ""), index]),
    );
    const ranked = visibleMoments
      .filter((item) => order.has(item.id))
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return ranked.length > 0 ? ranked : visibleMoments;
  }, [visibleMoments, advanced.ids, searchText]);

  const groups = useMemo(() => groupByMedia(orderedMoments), [orderedMoments]);

  const changeFilters = (next: MomentsFilterValues) => {
    setLikedOnly(next.likedOnly);
    setFilterCategory(next.categoryId);
    setFilterKind(next.kind);
    setFilterOrigin(next.origin);
  };

  return {
    query,
    setQuery,
    filterCategory,
    setFilterCategory,
    likedOnly,
    filterKind,
    filterOrigin,
    searchText,
    semanticSearching: advanced.searching,
    categories,
    categoryName,
    groups,
    changeFilters,
  };
};
