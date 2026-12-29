import { useEffect, useState } from "react";
import { loadPhotoCues } from "@/features/clips/load-photo-cues";
import { reelEntryFromClip } from "@/features/clips/save-moment";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { toast } from "@/features/shared/store/toast-store";
import type { SubtitleCue } from "@/lib/subtitles";
import {
  exportPhoto,
  type PhotoSubtitleOptions,
} from "@/services/clips/clip-service";
import { type Clip, useClipsStore } from "@/stores/clips-store";

export interface PhotoTarget {
  clip: Clip;
  /** Where the photo editor shows the frame, in the clip's timeline. */
  frameTime: number;
  /** Where to grab the frame inside the file, in seconds. */
  exportTime: number;
  note?: string;
}

export const useClipPhotoFlow = () => {
  const addClip = useClipsStore((store) => store.addClip);
  const removeClip = useClipsStore((store) => store.removeClip);
  const setClipPath = useClipsStore((store) => store.setPath);
  const setClipFrame = useClipsStore((store) => store.setFrame);
  const [photoTarget, setPhotoTarget] = useState<PhotoTarget | null>(null);
  const [photoCues, setPhotoCues] = useState<SubtitleCue[]>([]);
  const [photoExporting, setPhotoExporting] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  // A screenshot from the clip editor gets the subtitle lines around its
  // start moment when they are on the phone or can be fetched for the title.
  useEffect(() => {
    if (!photoTarget) return;
    let cancelled = false;
    setPhotoCues([]);
    void loadPhotoCues(photoTarget.clip).then((cues) => {
      if (!cancelled) setPhotoCues(cues);
    });
    return () => {
      cancelled = true;
    };
  }, [photoTarget]);

  const openPhoto = (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    // A cut clip file starts at the original saved start; a moment without a
    // file is grabbed from its source at the edited start time.
    const cutLength = Math.max(0, clip.endSeconds - clip.startSeconds);
    const exportTime = clip.path
      ? Math.max(
          0,
          Math.min(
            startSeconds - clip.startSeconds,
            Math.max(0, cutLength - 0.05),
          ),
        )
      : startSeconds;
    setPhotoMessage(null);
    setPhotoTarget({
      clip: { ...clip, startSeconds, endSeconds, note },
      frameTime: startSeconds,
      exportTime,
      note,
    });
  };

  const closePhoto = () => {
    if (photoExporting) return;
    setPhotoTarget(null);
    setPhotoMessage(null);
  };

  const handleSavePhoto = async (options: PhotoSubtitleOptions) => {
    if (!photoTarget || photoExporting) return;
    setPhotoExporting(true);
    setPhotoMessage("Saving the photo…");
    const { clip, frameTime, exportTime, note } = photoTarget;
    const entry = addClip({
      mediaId: clip.mediaId,
      mediaType: clip.mediaType,
      tmdbId: clip.tmdbId,
      title: clip.title,
      season: clip.season,
      episode: clip.episode,
      startSeconds: frameTime,
      endSeconds: frameTime,
      path: "",
      exported: true,
      kind: "photo",
      note,
      mode: clip.mode,
      magnet: clip.magnet,
      hash: clip.hash,
      downloadId: clip.downloadId,
      fileIndex: clip.fileIndex,
    });
    const resolvedEntry = reelEntryFromClip(clip);
    try {
      const sourceUri = await resolveReelEntryUri(resolvedEntry);
      try {
        const result = await exportPhoto({
          sourceUri,
          timeSeconds: exportTime,
          title: clip.title,
          options,
        });
        setClipPath(entry.id, result.path, result.galleryUri);
        setClipFrame(entry.id, `file://${result.path}`, frameTime);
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
      removeClip(entry.id);
      setPhotoMessage("The photo could not be saved. Try again.");
    } finally {
      setPhotoExporting(false);
    }
  };

  return {
    photoTarget,
    photoCues,
    photoExporting,
    photoMessage,
    openPhoto,
    closePhoto,
    handleSavePhoto,
  };
};
