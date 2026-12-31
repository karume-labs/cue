import type {
  BottomSheetBackdropProps,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, useWindowDimensions } from "react-native";
import type { MomentEditSheetProps } from "@/features/moments/moment-edit-sheet-props";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";
import type { Moment } from "@/stores/moments-store";
import { useMomentsStore } from "@/stores/moments-store";

export const MomentEditSheetStatePart = (props: MomentEditSheetProps) => {
  const { moment, exporting = false, onClose } = props;
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Landscape keeps the four actions in one row, so the footer stays short
  // above the keyboard. The width check keeps this off portrait phones when
  // the keyboard makes the window shorter than it is wide.
  const compactFooter = windowWidth >= 560 && windowHeight < 520;
  const snapPoints = useSheetSnapPoints("86%");
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const noteY = useRef(0);
  const { sheetRef, handleDismiss } = useControlledSheet(moment != null);
  const updateMoment = useMomentsStore((store) => store.updateMoment);
  useOverlayRegistration(moment != null);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!moment) return;
    setStart(moment.startSeconds);
    setEnd(moment.endSeconds);
    setNote(moment.note ?? "");
  }, [moment]);

  // Once the keyboard has taken its space, bring the note field into view.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, noteY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
  }, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const isPhoto = moment?.kind === "photo";
  const length = Math.max(0, end - start);
  const canSave = moment != null && (isPhoto || end > start) && !exporting;
  const trimmedNote = note.trim() || undefined;

  const adjustStart = (delta: number) => {
    setStart((prev) =>
      Math.max(0, Math.min(Math.max(0, end - 1), prev + delta)),
    );
  };

  const adjustEnd = (delta: number) => {
    setEnd((prev) => Math.max(start + 1, prev + delta));
  };

  const applyChanges = (target: Moment) => {
    updateMoment(target.id, {
      startSeconds: isPhoto ? target.startSeconds : start,
      endSeconds: isPhoto ? target.endSeconds : end,
      note: trimmedNote,
    });
  };

  const save = () => {
    if (!moment || !canSave) return;
    applyChanges(moment);
    onClose();
  };
  return {
    colors,
    sheetBottom,
    keyboardVisible,
    compactFooter,
    snapPoints,
    scrollRef,
    noteY,
    sheetRef,
    handleDismiss,
    start,
    end,
    note,
    setNote,
    renderBackdrop,
    isPhoto,
    length,
    canSave,
    trimmedNote,
    adjustStart,
    adjustEnd,
    applyChanges,
    save,
  };
};

export const useMomentEditSheetStatePart = MomentEditSheetStatePart;
