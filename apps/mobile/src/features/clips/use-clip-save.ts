import { useRef } from "react";
import {
  reelEntryFromClip,
  saveMomentFile,
} from "@/features/clips/save-moment";
import { toast } from "@/features/shared/store/toast-store";
import { saveFileToGallery } from "@/services/clips/clip-service";
import { type Clip, useClipsStore } from "@/stores/clips-store";

export const useClipSave = () => {
  const setClipPath = useClipsStore((store) => store.setPath);
  const savingClipRef = useRef<string | null>(null);

  const handleSaveClip = async (clip: Clip) => {
    if (savingClipRef.current === clip.id) return;
    const inGallery = Boolean(clip.galleryUri);
    const hasFile = Boolean(clip.path);
    const isPhoto = clip.kind === "photo";
    if (inGallery || (!hasFile && isPhoto)) return;
    savingClipRef.current = clip.id;
    try {
      if (hasFile) {
        const galleryUri = await saveFileToGallery(clip.path);
        if (galleryUri) {
          setClipPath(clip.id, clip.path, galleryUri);
          toast("Saved to your device.", "success");
        } else {
          toast(
            "Photo access is off. Turn it on in Settings or in onboarding, then try again.",
            "error",
          );
        }
      } else {
        const result = await saveMomentFile(reelEntryFromClip(clip));
        toast(
          result.galleryUri
            ? "Saved to your device."
            : "Clip saved in app storage. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      }
    } catch {
      // Keep the clip as it is: the range is still stored.
      toast("Could not save to your device.", "error");
    } finally {
      savingClipRef.current = null;
    }
  };

  return { handleSaveClip };
};
