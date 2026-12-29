import { useState } from "react";
import { reelEntryFromClip } from "@/features/clips/save-moment";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { toast } from "@/features/shared/store/toast-store";
import { deleteClipFile, exportClip } from "@/services/clips/clip-service";
import { type Clip, useClipsStore } from "@/stores/clips-store";

export const useClipEditFlow = () => {
  const updateClip = useClipsStore((store) => store.updateClip);
  const setClipPath = useClipsStore((store) => store.setPath);
  const [editingClip, setEditingClip] = useState<Clip | null>(null);
  const [editExporting, setEditExporting] = useState(false);
  const [editMessage, setEditMessage] = useState<string | null>(null);

  const openEdit = (clip: Clip) => {
    setEditMessage(null);
    setEditingClip(clip);
  };

  const closeEdit = () => {
    setEditingClip(null);
    setEditMessage(null);
  };

  const exportEdit = async (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    if (editExporting) return;
    setEditExporting(true);
    setEditMessage("Cutting the clip…");
    // Drop the old cut file from the lookup so the new range is cut from the
    // original source, not from the old clip file.
    const sourceEntry = reelEntryFromClip({
      ...clip,
      path: "",
      galleryUri: undefined,
      startSeconds,
      endSeconds,
      note,
    });
    try {
      const sourceUri = await resolveReelEntryUri(sourceEntry);
      try {
        const result = await exportClip({
          sourceUri,
          startSeconds,
          endSeconds,
          title: clip.title,
        });
        const oldPath = clip.path;
        updateClip(clip.id, { startSeconds, endSeconds, note });
        setClipPath(clip.id, result.path, result.galleryUri);
        // A same-name export replaces the file in place. When the path
        // changes, remove the old file unless another clip still uses it.
        if (
          oldPath &&
          oldPath !== result.path &&
          !useClipsStore.getState().clips.some((item) => item.path === oldPath)
        ) {
          deleteClipFile(oldPath);
        }
        setEditingClip(null);
        setEditMessage(null);
        toast(
          result.galleryUri
            ? "Clip saved to your gallery."
            : "Clip saved. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      } finally {
        stopReelStream(sourceEntry);
      }
    } catch (error) {
      console.error("Clip export failed:", error);
      setEditMessage(
        "The video could not be cut from the source. Press Keep moment to save the times and note.",
      );
    } finally {
      setEditExporting(false);
    }
  };

  return {
    editingClip,
    editExporting,
    editMessage,
    openEdit,
    closeEdit,
    exportEdit,
  };
};
