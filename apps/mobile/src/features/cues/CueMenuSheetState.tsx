import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useId, useRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useCueMenuStore } from "@/features/cues/cue-menu-store";
import { toastUndoRedo } from "@/features/shared/store/toast-undo-redo";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const CueMenuSheetState = () => {
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const overlayId = useId();
  const sheetRef = useRef<BottomSheetModal>(null);
  const target = useCueMenuStore((state) => state.target);
  const markHidden = useCueMenuStore((state) => state.markHidden);
  const close = useCueMenuStore((state) => state.close);
  const hideCue = useAppStore((state) => state.hideCue);
  const unhideCue = useAppStore((state) => state.unhideCue);
  const toggleLiked = useAppStore((state) => state.toggleLiked);
  const isLiked = useAppStore((state) =>
    target
      ? state.likedShows.some((item) => item.id === target.movie.id)
      : false,
  );
  const snapPoints = useSheetSnapPoints("50%");
  const isOpen = target !== null;

  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  // The sheet library locks a modal that is dismissed before it was presented:
  // its status then stays "dismissing", and every later present() draws
  // nothing. So dismiss() runs only while the sheet is really open, and a
  // finished dismiss clears the mark first.
  const isPresented = useRef(false);
  useEffect(() => {
    if (isOpen && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!isOpen && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [isOpen]);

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

  const handleToggleLike = () => {
    if (!target) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleLiked(target.movie);
    toastUndoRedo({
      message: isLiked ? "Removed from liked shows." : "Added to liked shows.",
      kind: isLiked ? "info" : "success",
      undoneMessage: isLiked
        ? "Added to liked shows."
        : "Removed from liked shows.",
      undoneKind: isLiked ? "success" : "info",
      onUndo: () => toggleLiked(target.movie),
      onRedo: () => toggleLiked(target.movie),
    });
  };

  return {
    close,
    colors,
    handleToggleLike,
    hideCue,
    isLiked,
    isPresented,
    markHidden,
    overlayId,
    renderBackdrop,
    sheetBottom,
    sheetRef,
    snapPoints,
    target,
    unhideCue,
  };
};

export const useCueMenuSheetState = CueMenuSheetState;
