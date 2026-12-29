import { useIsFocused, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { decodeSharedClip } from "@/lib/share";
import { useCategoriesStore } from "@/stores/categories-store";
import { useClipsStore } from "@/stores/clips-store";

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
  // A clip shared by link carries its own data. It opens first in the reel,
  // and can be kept in the user's own clips.
  const sharedRaw =
    typeof params.shared === "string"
      ? params.shared
      : Array.isArray(params.shared)
        ? params.shared[0]
        : undefined;
  const sharedData = useMemo(
    () => (sharedRaw ? decodeSharedClip(sharedRaw) : null),
    [sharedRaw],
  );

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // A player pushed over the reel pauses it and frees its video; coming back
  // resolves the source again so the reel keeps playing.
  const isFocused = useIsFocused();
  const clips = useClipsStore((store) => store.clips);
  const setClipLiked = useClipsStore((store) => store.setLiked);
  const addClip = useClipsStore((store) => store.addClip);
  const categories = useCategoriesStore((store) => store.categories);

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
    clips,
    setClipLiked,
    addClip,
    categoryNameById,
  };
};
