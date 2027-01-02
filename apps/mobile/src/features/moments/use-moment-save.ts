import { useRef } from "react";
import {
  reelEntryFromMoment,
  saveMomentFile,
} from "@/features/moments/save-moment";
import { toast } from "@/features/shared/store/toast-store";
import { openAppSettings } from "@/lib/system-settings";
import { saveFileToGallery } from "@/services/moments/moment-service";
import { type Moment, useMomentsStore } from "@/stores/moments-store";

export const useMomentSave = () => {
  const setMomentPath = useMomentsStore((store) => store.setPath);
  const savingMomentRef = useRef<string | null>(null);

  const handleSaveMoment = async (moment: Moment) => {
    if (savingMomentRef.current === moment.id) return;
    const inGallery = Boolean(moment.galleryUri);
    const hasFile = Boolean(moment.path);
    const isPhoto = moment.kind === "photo";
    if (inGallery || (!hasFile && isPhoto)) return;
    savingMomentRef.current = moment.id;
    try {
      if (hasFile) {
        const galleryUri = await saveFileToGallery(moment.path);
        if (galleryUri) {
          setMomentPath(moment.id, moment.path, galleryUri);
          toast("Saved to your device.", "success");
        } else {
          toast(
            "Photo access is off. Turn it on in Settings or in onboarding, then try again.",
            "error",
            { label: "Open Settings", onPress: openAppSettings },
          );
        }
      } else {
        const result = await saveMomentFile(reelEntryFromMoment(moment));
        toast(
          result.galleryUri
            ? "Saved to your device."
            : "Moment saved in app storage. Gallery save failed.",
          result.galleryUri ? "success" : "error",
        );
      }
    } catch {
      // Keep the moment as it is: the range is still stored.
      toast("Could not save to your device.", "error");
    } finally {
      savingMomentRef.current = null;
    }
  };

  return { handleSaveMoment };
};
