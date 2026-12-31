import { useState } from "react";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import {
  addPlayerMoment,
  savePlayerPhotoFile,
} from "@/features/player/lib/player-moments";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import type { PhotoSubtitleOptions } from "@/services/moments/moment-service";
import {
  type CarouselBase,
  useCarouselDraftStore,
} from "@/stores/carousel-draft-store";
import { useMomentsStore } from "@/stores/moments-store";

interface UsePlayerPhotoFlowArgs {
  route: PlayerRoute;
  title: string;
  videoSource: string | null;
  momentNote: string;
  playerNote: ReturnType<typeof useTimedNotice>;
}

export const usePlayerPhotoFlow = ({
  route,
  title,
  videoSource,
  momentNote,
  playerNote,
}: UsePlayerPhotoFlowArgs) => {
  // The photo editor: mounts only while it is open, so each photo starts with
  // the player's current subtitle style and the line at its own frame.
  const [photoFrameTime, setPhotoFrameTime] = useState<number | null>(null);
  const [photoExporting, setPhotoExporting] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  const openPhoto = (at: number) => {
    setPhotoMessage(null);
    setPhotoFrameTime(at);
  };

  const closePhoto = () => {
    if (photoExporting) return;
    setPhotoFrameTime(null);
    setPhotoMessage(null);
  };

  const carouselBase = (): CarouselBase => ({
    mediaId: route.mediaId,
    mediaType: route.mediaType,
    tmdbId: route.tmdbId,
    title,
    season: route.activeSeason,
    episode: route.activeEpisodeNum,
    note: momentNote.trim() || undefined,
    mode: route.mode,
    magnet: route.magnet,
    hash: route.hash,
    downloadId: route.downloadId,
    fileIndex: route.activeFileIndex,
  });

  const addToCarousel = async (options: PhotoSubtitleOptions) => {
    if (!videoSource || photoFrameTime == null || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Adding to carousel…");
    const at = photoFrameTime;
    try {
      const result = await savePlayerPhotoFile(videoSource, at, title, options);
      const count = useCarouselDraftStore.getState().addShot(carouselBase(), {
        path: result.path,
        galleryUri: result.galleryUri,
        frameSeconds: at,
      });
      setPhotoFrameTime(null);
      setPhotoMessage(null);
      playerNote.showNotice(
        `Shot added to carousel (${count}). Seek to the next frame and take another photo.`,
      );
    } catch (error) {
      console.error("Photo export failed:", error);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
  };

  const savePhoto = async (options: PhotoSubtitleOptions) => {
    if (!videoSource || photoFrameTime == null || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Saving the photo…");
    const at = photoFrameTime;
    const entry = addPlayerMoment({
      route,
      title,
      note: momentNote,
      startSeconds: at,
      endSeconds: at,
      exported: true,
      kind: "photo",
    });
    try {
      const result = await savePlayerPhotoFile(videoSource, at, title, options);
      const store = useMomentsStore.getState();
      store.setPath(entry.id, result.path, result.galleryUri);
      store.setFrame(entry.id, `file://${result.path}`, at);
      setPhotoFrameTime(null);
      setPhotoMessage(null);
      playerNote.showNotice(
        result.galleryUri
          ? "Photo saved to your gallery."
          : "Photo saved. Gallery save failed.",
      );
    } catch (error) {
      console.error("Photo export failed:", error);
      useMomentsStore.getState().removeMoment(entry.id);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
  };

  return {
    photoFrameTime,
    photoExporting,
    photoMessage,
    openPhoto,
    closePhoto,
    savePhoto,
    addToCarousel,
  };
};
