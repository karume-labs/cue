import type { usePlayerClipRecording } from "@/features/player/hooks/use-player-clip-recording";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import {
  addPlayerClip,
  attachClipFrame,
  cutPlayerClip,
} from "@/features/player/lib/player-clips";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import { useClipsStore } from "@/stores/clips-store";

interface UsePlayerClipActionsArgs {
  route: PlayerRoute;
  title: string;
  videoSource: string | null;
  currentTime: number;
  setIsPlaying: (playing: boolean) => void;
  playerNote: ReturnType<typeof useTimedNotice>;
  dismissSheet: () => void;
  openPhoto: (at: number) => void;
  recording: ReturnType<typeof usePlayerClipRecording>;
}

export const usePlayerClipActions = ({
  route,
  title,
  videoSource,
  currentTime,
  setIsPlaying,
  playerNote,
  dismissSheet,
  openPhoto,
  recording,
}: UsePlayerClipActionsArgs) => {
  const save = () => {
    const { clipStart, clipEnd, clipNote } = recording;
    if (clipStart == null || clipEnd == null) return;
    recording.stopPreview();
    // The moment is kept with its note and no file of its own: the reel
    // and the card open it from the source at the marked range.
    const entry = addPlayerClip({
      route,
      title,
      note: clipNote,
      startSeconds: clipStart,
      endSeconds: clipEnd,
    });
    void attachClipFrame(entry.id, videoSource, clipStart, clipEnd);
    dismissSheet();
    playerNote.showNotice("Saved to Clips.");
  };

  const exportClip = async () => {
    const { clipStart, clipEnd, clipNote } = recording;
    if (!videoSource || clipEnd == null || clipStart == null) return;
    if (recording.clipExporting) return;
    recording.stopPreview();
    // The moment is saved before the cut runs, so the clip is in the
    // list even when the cut fails on this device.
    const startAt = clipStart;
    const endAt = clipEnd;
    const entry = addPlayerClip({
      route,
      title,
      note: clipNote,
      startSeconds: startAt,
      endSeconds: endAt,
      exported: true,
    });
    recording.setClipExporting(true);
    recording.setClipMessage("Cutting the clip…");
    try {
      const result = await cutPlayerClip(videoSource, startAt, endAt, title);
      useClipsStore
        .getState()
        .setPath(entry.id, result.path, result.galleryUri);
      void attachClipFrame(entry.id, videoSource, startAt, endAt);
      dismissSheet();
      playerNote.showNotice(
        result.galleryUri
          ? "Clip saved to your gallery."
          : "Clip saved. Gallery save failed.",
      );
    } catch (error) {
      console.error("Clip export failed:", error);
      void attachClipFrame(entry.id, videoSource, startAt, endAt);
      dismissSheet();
      playerNote.showNotice("The moment is in Clips, but the file cut failed.");
    } finally {
      recording.setClipExporting(false);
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

  return { save, exportClip, makePhoto, cancel, close, minimise };
};
