import { useMemo, useState } from "react";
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
  const [entries] = useState<ReelEntry[]>(() => {
    const searchText = normalizeQuery(query);
    const name = (id?: string) => (id ? categoryNameById.get(id) : undefined);
    const matches = (text: string) =>
      !searchText || normalizeQuery(text).includes(searchText);

    const toEntry = (item: Moment): ReelEntry => ({
      id: item.id,
      title: item.title,
      note: item.note?.trim() || undefined,
      categoryName: name(item.categoryId),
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
  });

  // The like shown on each page comes from the store, so the heart is right
  // even when the same moment was liked from the list.
  const likedById = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of moments) map.set(item.id, Boolean(item.liked));
    return map;
  }, [moments]);

  const pages = useMemo(
    () =>
      entries.map((entry) => ({
        ...entry,
        liked: likedById.get(entry.id) ?? entry.liked,
      })),
    [entries, likedById],
  );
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
    likedById,
    pages,
  };
};
