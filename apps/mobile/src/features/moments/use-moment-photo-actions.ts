import type { PhotoTarget } from "@/features/moments/moment-photo-target";
import { reelEntryFromMoment } from "@/features/moments/save-moment";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { toast } from "@/features/shared/store/toast-store";
import {
  exportPhoto,
  type PhotoSubtitleOptions,
} from "@/services/moments/moment-service";
import { useCarouselDraftStore } from "@/stores/carousel-draft-store";
import { useMomentsStore } from "@/stores/moments-store";

interface UseMomentPhotoActionsArgs {
  photoTarget: PhotoTarget | null;
  photoExporting: boolean;
  setPhotoExporting: (value: boolean) => void;
  setPhotoMessage: (value: string | null) => void;
  setPhotoTarget: (value: PhotoTarget | null) => void;
}

export const useMomentPhotoActions = ({
  photoTarget,
  photoExporting,
  setPhotoExporting,
  setPhotoMessage,
  setPhotoTarget,
}: UseMomentPhotoActionsArgs) => {
  const addMoment = useMomentsStore((store) => store.addMoment);
  const removeMoment = useMomentsStore((store) => store.removeMoment);
  const setMomentPath = useMomentsStore((store) => store.setPath);
  const setMomentFrame = useMomentsStore((store) => store.setFrame);

  const handleSavePhoto = async (options: PhotoSubtitleOptions) => {
    if (!photoTarget || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Saving the photo…");
    const { moment, frameTime, exportTime, note } = photoTarget;
    const entry = addMoment({
      mediaId: moment.mediaId,
      mediaType: moment.mediaType,
      tmdbId: moment.tmdbId,
      title: moment.title,
      season: moment.season,
      episode: moment.episode,
      startSeconds: frameTime,
      endSeconds: frameTime,
      path: "",
      exported: true,
      kind: "photo",
      note,
      mode: moment.mode,
      magnet: moment.magnet,
      hash: moment.hash,
      downloadId: moment.downloadId,
      fileIndex: moment.fileIndex,
    });
    const resolvedEntry = reelEntryFromMoment(moment);
    try {
      const sourceUri = await resolveReelEntryUri(resolvedEntry);
      try {
        const result = await exportPhoto({
          sourceUri,
          timeSeconds: exportTime,
          title: moment.title,
          options,
        });
        setMomentPath(entry.id, result.path, result.galleryUri);
        setMomentFrame(entry.id, `file://${result.path}`, frameTime);
        setPhotoTarget(null);
        setPhotoMessage(null);
        toast(
          result.galleryUri
            ? "Photo saved to your gallery."
            : "Photo saved. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      } finally {
        stopReelStream(resolvedEntry);
      }
    } catch (error) {
      console.error("Photo export failed:", error);
      removeMoment(entry.id);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
  };

  const addToCarousel = async (options: PhotoSubtitleOptions) => {
    if (!photoTarget || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Adding to carousel…");
    const { moment, exportTime, note } = photoTarget;
    const resolvedEntry = reelEntryFromMoment(moment);
    try {
      const sourceUri = await resolveReelEntryUri(resolvedEntry);
      try {
        const result = await exportPhoto({
          sourceUri,
          timeSeconds: exportTime,
          title: moment.title,
          options,
        });
        const count = useCarouselDraftStore.getState().addShot(
          {
            mediaId: moment.mediaId,
            mediaType: moment.mediaType,
            tmdbId: moment.tmdbId,
            title: moment.title,
            season: moment.season,
            episode: moment.episode,
            note: note?.trim() || undefined,
            mode: moment.mode,
            magnet: moment.magnet,
            hash: moment.hash,
            downloadId: moment.downloadId,
            fileIndex: moment.fileIndex,
          },
          {
            path: result.path,
            galleryUri: result.galleryUri,
            frameSeconds: exportTime,
          },
        );
        setPhotoTarget(null);
        setPhotoMessage(null);
        toast(`Shot added to carousel (${count}).`, "success");
      } finally {
        stopReelStream(resolvedEntry);
      }
    } catch (error) {
      console.error("Photo export failed:", error);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
  };

  return { handleSavePhoto, addToCarousel };
};
