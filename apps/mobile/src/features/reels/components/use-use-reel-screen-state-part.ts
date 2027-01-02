import { useIsFocused, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mergeCategories } from "@/features/moments/predefined-categories";
import { decodeSharedMoment } from "@/lib/share";
import { useCategoriesStore } from "@/stores/categories-store";
import { useMomentsStore } from "@/stores/moments-store";

export const useReelScreenStatePart = () => {
  const params = useLocalSearchParams<{
    start?: string;
    q?: string;
    category?: string;
    liked?: string;
    kind?: string;
    origin?: string;
    shared?: string;
  }>();
  const query = typeof params.q === "string" ? params.q : "";
  const categoryFilter =
    typeof params.category === "string" && params.category
      ? params.category
      : null;
  const likedOnly = params.liked === "1";
  const kindFilter =
    params.kind === "photo" || params.kind === "video" ? params.kind : null;
  const originFilter =
    params.origin === "shared" || params.origin === "mine"
      ? params.origin
      : null;
  const startId = typeof params.start === "string" ? params.start : undefined;
  // A moment shared by link carries its own data. It opens first in the reel,
  // and can be kept in the user's own moments.
  const sharedRaw =
    typeof params.shared === "string"
      ? params.shared
      : Array.isArray(params.shared)
        ? params.shared[0]
        : undefined;
  const sharedData = useMemo(
    () => (sharedRaw ? decodeSharedMoment(sharedRaw) : null),
    [sharedRaw],
  );

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // A player pushed over the reel pauses it and frees its video; coming back
  // resolves the source again so the reel keeps playing.
  const isFocused = useIsFocused();
  const moments = useMomentsStore((store) => store.moments);
  const setMomentLiked = useMomentsStore((store) => store.setLiked);
  const addMoment = useMomentsStore((store) => store.addMoment);
  const userCategories = useCategoriesStore((store) => store.categories);
  const categories = useMemo(
    () => mergeCategories(userCategories),
    [userCategories],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  // The list is fixed when the reel opens: liking a moment must not reshuffle
  // the pages under the user's finger.
  return {
    query,
    categoryFilter,
    likedOnly,
    kindFilter,
    originFilter,
    startId,
    sharedData,
    height,
    insets,
    isFocused,
    moments,
    setMomentLiked,
    addMoment,
    categoryNameById,
  };
};
