import { useCallback, useEffect, useRef, useState } from "react";

export const usePlayerClipRecording = () => {
  const [clipStart, setClipStart] = useState<number | null>(null);
  const [clipEnd, setClipEnd] = useState<number | null>(null);
  const [clipExporting, setClipExporting] = useState(false);
  const [clipMessage, setClipMessage] = useState<string | null>(null);
  // What the user writes about the moment. Both ways of keeping it take the
  // same note: the moment alone, or the moment plus the cut video.
  const [clipNote, setClipNote] = useState("");
  // A clip with no end yet is a recording that is still running. Hiding the
  // sheet leaves it running and puts a pill over the picture instead.
  const [clipMinimised, setClipMinimised] = useState(false);
  const [confirmDiscardClip, setConfirmDiscardClip] = useState(false);
  // Preview of the marked range: the player jumps to the start, plays to the
  // end, then pauses by itself so the user can judge the cut before saving.
  const [clipPreviewing, setClipPreviewing] = useState(false);
  const clipPreviewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopPreview = useCallback(() => {
    if (clipPreviewTimer.current) clearTimeout(clipPreviewTimer.current);
    clipPreviewTimer.current = null;
    setClipPreviewing(false);
  }, []);
  useEffect(
    () => () => {
      if (clipPreviewTimer.current) clearTimeout(clipPreviewTimer.current);
    },
    [],
  );

  const startNew = (at: number) => {
    stopPreview();
    setClipStart(at);
    setClipEnd(null);
    setClipMessage(null);
    setClipNote("");
  };

  const clearMarks = () => {
    setClipStart(null);
    setClipEnd(null);
    setClipMessage(null);
    setClipMinimised(false);
  };

  const adjustStart = (duration: number, delta: number) => {
    if (clipStart == null) return;
    stopPreview();
    const limit = clipEnd != null ? clipEnd - 1 : duration;
    setClipStart(Math.max(0, Math.min(limit, clipStart + delta)));
  };

  const adjustEnd = (duration: number, delta: number) => {
    if (clipStart == null) return;
    stopPreview();
    setClipEnd((prev) => {
      const base = prev ?? clipStart + 10;
      const limit = duration > 0 ? duration : base + delta;
      return Math.max(clipStart + 1, Math.min(limit, base + delta));
    });
  };

  const setEndHere = (currentTime: number) => {
    if (clipStart == null) return;
    if (currentTime <= clipStart) {
      setClipMessage("Let it play a little, then set the end.");
      return;
    }
    setClipEnd(currentTime);
    setClipMessage(null);
  };

  const togglePreview = (
    seekTo: (at: number) => void,
    setIsPlaying: (playing: boolean) => void,
  ) => {
    if (clipEnd == null || clipStart == null) return;
    if (clipPreviewing) {
      stopPreview();
      setIsPlaying(false);
      return;
    }
    seekTo(clipStart);
    setIsPlaying(true);
    setClipPreviewing(true);
    clipPreviewTimer.current = setTimeout(
      () => {
        setIsPlaying(false);
        setClipPreviewing(false);
        clipPreviewTimer.current = null;
      },
      Math.max(600, (clipEnd - clipStart) * 1000),
    );
  };

  const closeSheet = (): boolean => {
    stopPreview();
    setClipMessage(null);
    // Swiping the sheet away must not kill a running recording: it
    // minimises into the pill instead. A finished or empty clip is dropped.
    if (clipStart != null && clipEnd == null) {
      setClipMinimised(true);
      return false;
    }
    clearMarks();
    return true;
  };

  return {
    clipStart,
    setClipStart,
    clipEnd,
    setClipEnd,
    clipExporting,
    setClipExporting,
    clipMessage,
    setClipMessage,
    clipNote,
    setClipNote,
    clipMinimised,
    setClipMinimised,
    confirmDiscardClip,
    setConfirmDiscardClip,
    clipPreviewing,
    stopPreview,
    startNew,
    clearMarks,
    adjustStart,
    adjustEnd,
    setEndHere,
    togglePreview,
    closeSheet,
  };
};
