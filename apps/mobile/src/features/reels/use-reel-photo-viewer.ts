import { useCallback, useState } from "react";
import { photoUri } from "@/features/moments/moment-photo-uris";
import type { ReelEntry } from "@/features/reels/types";

export interface ReelPhotoViewer {
  photos: string[];
  index: number;
}

export const useReelPhotoViewer = () => {
  const [viewer, setViewer] = useState<ReelPhotoViewer | null>(null);

  const openPeep = useCallback((entry: ReelEntry, index: number) => {
    if (entry.kind !== "photo") return;
    const paths = entry.photos?.length
      ? entry.photos
      : entry.path
        ? [entry.path]
        : [];
    const photos = paths.length
      ? paths.map(photoUri)
      : entry.poster
        ? [entry.poster]
        : [];
    if (photos.length === 0) return;
    setViewer({
      photos,
      index: Math.min(Math.max(0, index), photos.length - 1),
    });
  }, []);

  const closePeep = useCallback(() => setViewer(null), []);
  return { viewer, openPeep, closePeep };
};
