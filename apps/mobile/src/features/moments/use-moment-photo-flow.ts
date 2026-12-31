import { useEffect, useState } from "react";
import { loadPhotoCues } from "@/features/moments/load-photo-cues";
import type { PhotoTarget } from "@/features/moments/moment-photo-target";
import { useMomentPhotoActions } from "@/features/moments/use-moment-photo-actions";
import type { SubtitleCue } from "@/lib/subtitles";
import type { Moment } from "@/stores/moments-store";

export type { PhotoTarget } from "@/features/moments/moment-photo-target";

export const useMomentPhotoFlow = () => {
  const [photoTarget, setPhotoTarget] = useState<PhotoTarget | null>(null);
  const [photoCues, setPhotoCues] = useState<SubtitleCue[]>([]);
  const [photoExporting, setPhotoExporting] = useState(false);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  // A screenshot from the moment editor gets the subtitle lines around its
  // start moment when they are on the phone or can be fetched for the title.
  useEffect(() => {
    if (!photoTarget) return;
    let cancelled = false;
    setPhotoCues([]);
    void loadPhotoCues(photoTarget.moment).then((cues) => {
      if (!cancelled) setPhotoCues(cues);
    });
    return () => {
      cancelled = true;
    };
  }, [photoTarget]);

  const openPhoto = (
    moment: Moment,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => {
    // A cut moment file starts at the original saved start; a moment without a
    // file is grabbed from its source at the edited start time.
    const cutLength = Math.max(0, moment.endSeconds - moment.startSeconds);
    const exportTime = moment.path
      ? Math.max(
          0,
          Math.min(
            startSeconds - moment.startSeconds,
            Math.max(0, cutLength - 0.05),
          ),
        )
      : startSeconds;
    setPhotoMessage(null);
    setPhotoTarget({
      moment: { ...moment, startSeconds, endSeconds, note },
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

  const actions = useMomentPhotoActions({
    photoTarget,
    photoExporting,
    setPhotoExporting,
    setPhotoMessage,
    setPhotoTarget,
  });

  return {
    photoTarget,
    photoCues,
    photoExporting,
    photoMessage,
    openPhoto,
    closePhoto,
    handleSavePhoto: actions.handleSavePhoto,
    addToCarousel: actions.addToCarousel,
  };
};
