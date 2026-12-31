import type { usePlayerMomentRecording } from "@/features/player/hooks/use-player-moment-recording";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import {
  addPlayerMoment,
  attachMomentFrame,
  cutPlayerMoment,
} from "@/features/player/lib/player-moments";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import { useMomentsStore } from "@/stores/moments-store";

interface UsePlayerMomentActionsArgs {
  route: PlayerRoute;
  title: string;
  videoSource: string | null;
  currentTime: number;
  setIsPlaying: (playing: boolean) => void;
  playerNote: ReturnType<typeof useTimedNotice>;
  dismissSheet: () => void;
  openPhoto: (at: number) => void;
  recording: ReturnType<typeof usePlayerMomentRecording>;
}

export const usePlayerMomentActions = ({
  route,
  title,
  videoSource,
  currentTime,
  setIsPlaying,
  playerNote,
  dismissSheet,
  openPhoto,
  recording,
}: UsePlayerMomentActionsArgs) => {
  const save = () => {
    const { momentStart, momentEnd, momentNote } = recording;
    if (momentStart == null || momentEnd == null) return;
    recording.stopPreview();
    // The moment is kept with its note and no file of its own: the reel
    // and the card open it from the source at the marked range.
    const entry = addPlayerMoment({
      route,
      title,
      note: momentNote,
      startSeconds: momentStart,
      endSeconds: momentEnd,
    });
    void attachMomentFrame(entry.id, videoSource, momentStart, momentEnd);
    dismissSheet();
    playerNote.showNotice("Saved to Moments.");
  };

  const exportMoment = async () => {
    const { momentStart, momentEnd, momentNote } = recording;
    if (!videoSource || momentEnd == null || momentStart == null) return;
    if (recording.momentExporting) return;
    recording.stopPreview();
    // The moment is saved before the cut runs, so the moment is in the
    // list even when the cut fails on this device.
    const startAt = momentStart;
    const endAt = momentEnd;
    const entry = addPlayerMoment({
      route,
      title,
      note: momentNote,
      startSeconds: startAt,
      endSeconds: endAt,
      exported: true,
    });
    recording.setMomentExporting(true);
    recording.setMomentMessage("Cutting the moment…");
    try {
      const result = await cutPlayerMoment(videoSource, startAt, endAt, title);
      useMomentsStore
        .getState()
        .setPath(entry.id, result.path, result.galleryUri);
      void attachMomentFrame(entry.id, videoSource, startAt, endAt);
      dismissSheet();
      playerNote.showNotice(
        result.galleryUri
          ? "Moment saved to your gallery."
          : "Moment saved. Gallery save failed.",
      );
    } catch (error) {
      console.error("Moment export failed:", error);
      void attachMomentFrame(entry.id, videoSource, startAt, endAt);
      dismissSheet();
      playerNote.showNotice(
        "The moment is in Moments, but the file cut failed.",
      );
    } finally {
      recording.setMomentExporting(false);
    }
  };

  const makePhoto = () => {
    recording.stopPreview();
    recording.clearMarks();
    setIsPlaying(false);
    dismissSheet();
    openPhoto(currentTime);
  };

  const cancel = () => {
    recording.stopPreview();
    recording.clearMarks();
    dismissSheet();
  };

  const close = () => {
    if (recording.closeSheet()) dismissSheet();
  };

  const minimise = () => {
    dismissSheet();
  };

  return { save, exportMoment, makePhoto, cancel, close, minimise };
};
