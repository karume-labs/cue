import { useState } from "react";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import {
  addPlayerClip,
  savePlayerPhotoFile,
} from "@/features/player/lib/player-clips";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import type { PhotoSubtitleOptions } from "@/services/clips/clip-service";
import { useClipsStore } from "@/stores/clips-store";

interface UsePlayerPhotoFlowArgs {
  route: PlayerRoute;
  title: string;
  videoSource: string | null;
  clipNote: string;
  playerNote: ReturnType<typeof useTimedNotice>;
}

export const usePlayerPhotoFlow = ({
  route,
  title,
  videoSource,
  clipNote,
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

  const savePhoto = async (options: PhotoSubtitleOptions) => {
    if (!videoSource || photoFrameTime == null || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Saving the photo…");
    const at = photoFrameTime;
    const entry = addPlayerClip({
      route,
      title,
      note: clipNote,
      startSeconds: at,
      endSeconds: at,
      exported: true,
      kind: "photo",
    });
    try {
      const result = await savePlayerPhotoFile(videoSource, at, title, options);
      const store = useClipsStore.getState();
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
      useClipsStore.getState().removeClip(entry.id);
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
  };
};
