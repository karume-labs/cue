import { useState } from "react";
import { reelEntryFromMoment } from "@/features/moments/save-moment";
import {
  resolveReelEntryUri,
  stopReelStream,
} from "@/features/reels/use-reel-source";
import { toast } from "@/features/shared/store/toast-store";
import {
  deleteMomentFile,
  exportMoment,
} from "@/services/moments/moment-service";
import { type Moment, useMomentsStore } from "@/stores/moments-store";

export const useMomentEditFlow = () => {
  const updateMoment = useMomentsStore((store) => store.updateMoment);
  const setMomentPath = useMomentsStore((store) => store.setPath);
  const [editingMoment, setEditingMoment] = useState<Moment | null>(null);
  const [editExporting, setEditExporting] = useState(false);
  const [editMessage, setEditMessage] = useState<string | null>(null);

  const openEdit = (moment: Moment) => {
    setEditMessage(null);
    setEditingMoment(moment);
  };

  const closeEdit = () => {
    setEditingMoment(null);
    setEditMessage(null);
  };

  const exportEdit = async (
    moment: Moment,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    if (editExporting) return;
    setEditExporting(true);
    setEditMessage("Cutting the moment…");
    // Drop the old cut file from the lookup so the new range is cut from the
    // original source, not from the old moment file.
    const sourceEntry = reelEntryFromMoment({
      ...moment,
      path: "",
      galleryUri: undefined,
      startSeconds,
      endSeconds,
      note,
    });
    try {
      const sourceUri = await resolveReelEntryUri(sourceEntry);
      try {
        const result = await exportMoment({
          sourceUri,
          startSeconds,
          endSeconds,
          title: moment.title,
        });
        const oldPath = moment.path;
        updateMoment(moment.id, { startSeconds, endSeconds, note });
        setMomentPath(moment.id, result.path, result.galleryUri);
        // A same-name export replaces the file in place. When the path
        // changes, remove the old file unless another moment still uses it.
        if (
          oldPath &&
          oldPath !== result.path &&
          !useMomentsStore
            .getState()
            .moments.some((item) => item.path === oldPath)
        ) {
          deleteMomentFile(oldPath);
        }
        setEditingMoment(null);
        setEditMessage(null);
        toast(
          result.galleryUri
            ? "Moment saved to your gallery."
            : "Moment saved. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      } finally {
        stopReelStream(sourceEntry);
      }
    } catch (error) {
      console.error("Moment export failed:", error);
      setEditMessage(
        "The video could not be cut from the source. Press Keep moment to save the times and note.",
      );
    } finally {
      setEditExporting(false);
    }
  };

  return {
    editingMoment,
    editExporting,
    editMessage,
    openEdit,
    closeEdit,
    exportEdit,
  };
};
