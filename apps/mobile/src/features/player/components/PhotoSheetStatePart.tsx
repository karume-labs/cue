import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  MAX_OFFSET,
  type PhotoSheetProps,
  roundOffset,
} from "@/features/player/components/photo-sheet-state-values";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { findActiveCue } from "@/lib/subtitles";

export const PhotoSheetStatePart = (props: PhotoSheetProps) => {
  const {
    frameTime,
    cues,
    initialFontSize,
    initialColor,
    initialPosition,
    initialBackgroundOpacity,
  } = props;
  const overlayId = useId();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [color, setColor] = useState(initialColor);
  const [position, setPosition] = useState(initialPosition);
  const [backgroundOpacity, setBackgroundOpacity] = useState(
    initialBackgroundOpacity,
  );
  // How far from the frame the subtitle picker looks, in seconds.
  const [offset, setOffset] = useState(0);
  // Cue index -> text, for the lines that go on the photo. The line at the
  // frame starts in; the user adds or removes lines from there.
  const [included, setIncluded] = useState<Record<number, string>>(() => {
    const first = findActiveCue(cues, frameTime, 0);
    return first ? { [first.index]: first.text } : {};
  });

  useEffect(() => {
    sheetRef.current?.present();
    return () => setOverlayOpen(overlayId, false);
  }, [overlayId]);

  const snapPoints = useSheetSnapPoints("82%");
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="none"
      />
    ),
    [],
  );

  const targetTime = frameTime + offset;
  const activeCue = useMemo(
    () => findActiveCue(cues, targetTime, 0),
    [cues, targetTime],
  );
  const selectedLines = useMemo(
    () =>
      Object.keys(included)
        .map(Number)
        .sort((a, b) => a - b)
        .map((index) => included[index])
        .filter(Boolean),
    [included],
  );

  const shiftOffset = (delta: number) => {
    setOffset((prev) => {
      const next = roundOffset(
        Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, prev + delta)),
      );
      return next;
    });
  };

  // Jump to the previous or the next subtitle line around the frame.
  const jumpLine = (direction: 1 | -1) => {
    if (cues.length === 0) return;
    const cue =
      direction > 0
        ? cues.find((item) => item.start > targetTime + 0.05)
        : [...cues].reverse().find((item) => item.start < targetTime - 0.05);
    if (!cue) return;
    const middle = cue.start + Math.min(0.3, (cue.end - cue.start) / 2);
    const next = roundOffset(
      Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, middle - frameTime)),
    );
    setOffset(next);
  };
  return {
    overlayId,
    sheetBottom,
    sheetRef,
    fontSize,
    setFontSize,
    color,
    setColor,
    position,
    setPosition,
    backgroundOpacity,
    setBackgroundOpacity,
    offset,
    setOffset,
    included,
    setIncluded,
    snapPoints,
    renderBackdrop,
    targetTime,
    activeCue,
    selectedLines,
    shiftOffset,
    jumpLine,
  };
};

export const usePhotoSheetStatePart = PhotoSheetStatePart;
