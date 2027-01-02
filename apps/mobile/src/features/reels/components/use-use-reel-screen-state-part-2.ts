import { useMemo } from "react";
import { episodeLabel } from "@/features/moments/group-by-media";
import { useReelScreenStatePart } from "@/features/reels/components/use-use-reel-screen-state-part";
import type { ReelEntry } from "@/features/reels/types";
import { normalizeQuery } from "@/features/search/engine";
import { formatTime } from "@/lib/format";
import { momentShareUrl } from "@/lib/share";
import type { Moment } from "@/stores/moments-store";

export const useReelScreenStatePart2 = () => {
  const useReelScreenStatePartResult = useReelScreenStatePart();
  const { query, categoryFilter, likedOnly } = useReelScreenStatePartResult;
  const { kindFilter, originFilter, startId } = useReelScreenStatePartResult;
  const { sharedData, height, insets } = useReelScreenStatePartResult;
  const { isFocused, moments, setMomentLiked } = useReelScreenStatePartResult;
  const { addMoment, categoryNameById } = useReelScreenStatePartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the list stays fixed while the reel is open; changing filters rebuilds it.
  const entries = useMemo<ReelEntry[]>(() => {
    const searchText = normalizeQuery(query);
    const name = (id?: string) => (id ? categoryNameById.get(id) : undefined);
    const matches = (text: string) =>
      !searchText || normalizeQuery(text).includes(searchText);

    const toEntry = (item: Moment): ReelEntry => ({
      id: item.id,
      title: item.title,
      note: item.note?.trim() || undefined,
      categoryId: item.categoryId,
      categoryName: name(item.categoryId),
      rewatchCount: item.rewatchCount,
      label: [
        episodeLabel(item.season, item.episode),
        item.kind === "photo"
          ? `${formatTime(item.startSeconds)} · Photo`
          : `${formatTime(item.startSeconds)} → ${formatTime(item.endSeconds)}`,
      ]
        .filter(Boolean)
        .join(" · "),
      kind: item.kind,
      photos: item.photos?.map((photo) => photo.path),
      // A cut moment already holds only its own seconds; a moment without a file
      // of its own plays the marked range out of the original instead.
      start: item.path ? 0 : item.startSeconds,
      end: item.path ? undefined : item.endSeconds,
      liked: Boolean(item.liked),
      shareUrl: momentShareUrl(item),
      poster: item.frameUri,
      path: item.path || undefined,
      galleryUri: item.galleryUri,
      mode: item.mode,
      magnet: item.magnet,
      hash: item.hash,
      downloadId: item.downloadId,
      fileIndex: item.fileIndex,
      mediaType: item.mediaType,
      tmdbId: item.tmdbId,
      season: item.season,
      episode: item.episode,
    });

    const list = moments
      .filter((item) => {
        if (categoryFilter && item.categoryId !== categoryFilter) return false;
        if (likedOnly && !item.liked) return false;
        if (kindFilter === "photo" && item.kind !== "photo") return false;
        if (kindFilter === "video" && item.kind === "photo") return false;
        if (originFilter === "shared" && item.origin !== "shared") return false;
        if (originFilter === "mine" && item.origin === "shared") return false;
        return matches(
          [item.title, item.note ?? "", name(item.categoryId) ?? ""].join(" "),
        );
      })
      .map(toEntry);

    if (sharedData) {
      const sharedEntry: ReelEntry = {
        id: "shared-moment",
        title: sharedData.title,
        note: sharedData.note,
        label: [
          episodeLabel(sharedData.season, sharedData.episode),
          `${formatTime(sharedData.start)} → ${formatTime(sharedData.end)}`,
        ]
          .filter(Boolean)
          .join(" · "),
        start: sharedData.start,
        end: sharedData.end,
        liked: false,
        kind: "video",
        mode: sharedData.mode,
        magnet: sharedData.magnet,
        hash: sharedData.hash,
        downloadId: sharedData.downloadId,
        fileIndex: sharedData.fileIndex,
        mediaType: sharedData.mediaType,
        tmdbId: sharedData.tmdbId,
        season: sharedData.season,
        episode: sharedData.episode,
      };
      list.unshift(sharedEntry);
    }
    return list;
  }, [
    query,
    categoryFilter,
    likedOnly,
    kindFilter,
    originFilter,
    sharedData,
    categoryNameById,
  ]);

  // Like, category and rewatch count come from the store, so the page follows
  // a change made from the heart, the bookmark sheet or a replay.
  const pages = useMemo(() => {
    const byId = new Map(moments.map((item) => [item.id, item]));
    return entries.map((entry) => {
      const moment = byId.get(entry.id);
      if (!moment) return entry;
      return {
        ...entry,
        liked: Boolean(moment.liked),
        categoryId: moment.categoryId,
        categoryName: moment.categoryId
          ? categoryNameById.get(moment.categoryId)
          : undefined,
        rewatchCount: moment.rewatchCount,
      };
    });
  }, [entries, moments, categoryNameById]);
  return {
    likedOnly,
    startId,
    sharedData,
    height,
    insets,
    isFocused,
    setMomentLiked,
    addMoment,
    entries,
    pages,
  };
};
