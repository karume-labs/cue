import { useCallback, useEffect, useRef, useState } from "react";

export const usePlayerMomentRecording = () => {
  const [momentStart, setMomentStart] = useState<number | null>(null);
  const [momentEnd, setMomentEnd] = useState<number | null>(null);
  const [momentExporting, setMomentExporting] = useState(false);
  const [momentMessage, setMomentMessage] = useState<string | null>(null);
  // What the user writes about the moment. Both ways of keeping it take the
  // same note: the moment alone, or the moment plus the cut video.
  const [momentNote, setMomentNote] = useState("");
  // A moment with no end yet is a recording that is still running. Hiding the
  // sheet leaves it running and puts a pill over the picture instead.
  const [momentMinimised, setMomentMinimised] = useState(false);
  const [confirmDiscardMoment, setConfirmDiscardMoment] = useState(false);
  // Preview of the marked range: the player jumps to the start, plays to the
  // end, then pauses by itself so the user can judge the cut before saving.
  const [momentPreviewing, setMomentPreviewing] = useState(false);
  const momentPreviewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopPreview = useCallback(() => {
    if (momentPreviewTimer.current) clearTimeout(momentPreviewTimer.current);
    momentPreviewTimer.current = null;
    setMomentPreviewing(false);
  }, []);
  useEffect(
    () => () => {
      if (momentPreviewTimer.current) clearTimeout(momentPreviewTimer.current);
    },
    [],
  );

  const startNew = (at: number) => {
    stopPreview();
    setMomentStart(at);
    setMomentEnd(null);
    setMomentMessage(null);
    setMomentNote("");
  };

  const clearMarks = () => {
    setMomentStart(null);
    setMomentEnd(null);
    setMomentMessage(null);
    setMomentMinimised(false);
  };

  const adjustStart = (duration: number, delta: number) => {
    if (momentStart == null) return;
    stopPreview();
    const limit = momentEnd != null ? momentEnd - 1 : duration;
    setMomentStart(Math.max(0, Math.min(limit, momentStart + delta)));
  };

  const adjustEnd = (duration: number, delta: number) => {
    if (momentStart == null) return;
    stopPreview();
    setMomentEnd((prev) => {
      const base = prev ?? momentStart + 10;
      const limit = duration > 0 ? duration : base + delta;
      return Math.max(momentStart + 1, Math.min(limit, base + delta));
    });
  };

  const setEndHere = (currentTime: number) => {
    if (momentStart == null) return;
    if (currentTime <= momentStart) {
      setMomentMessage("Let it play a little, then set the end.");
      return;
    }
    setMomentEnd(currentTime);
    setMomentMessage(null);
  };

  const togglePreview = (
    seekTo: (at: number) => void,
    setIsPlaying: (playing: boolean) => void,
  ) => {
    if (momentEnd == null || momentStart == null) return;
    if (momentPreviewing) {
      stopPreview();
      setIsPlaying(false);
      return;
    }
    seekTo(momentStart);
    setIsPlaying(true);
    setMomentPreviewing(true);
    momentPreviewTimer.current = setTimeout(
      () => {
        setIsPlaying(false);
        setMomentPreviewing(false);
        momentPreviewTimer.current = null;
      },
      Math.max(600, (momentEnd - momentStart) * 1000),
    );
  };

  const closeSheet = (): boolean => {
    stopPreview();
    setMomentMessage(null);
    // Swiping the sheet away must not kill a running recording: it
    // minimises into the pill instead. A finished or empty moment is dropped.
    if (momentStart != null && momentEnd == null) {
      setMomentMinimised(true);
      return false;
    }
    clearMarks();
    return true;
  };

  return {
    momentStart,
    setMomentStart,
    momentEnd,
    setMomentEnd,
    momentExporting,
    setMomentExporting,
    momentMessage,
    setMomentMessage,
    momentNote,
    setMomentNote,
    momentMinimised,
    setMomentMinimised,
    confirmDiscardMoment,
    setConfirmDiscardMoment,
    momentPreviewing,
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
