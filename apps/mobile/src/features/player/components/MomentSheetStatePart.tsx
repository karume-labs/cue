import type {
  BottomSheetBackdropProps,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { Play, RotateCcw } from "lucide-react-native";
import { useCallback, useEffect, useId, useRef } from "react";
import { Keyboard, useWindowDimensions } from "react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { MomentSheetProps } from "@/features/player/components/moment-sheet-props";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";

export const MomentSheetStatePart = (props: MomentSheetProps) => {
  const {
    startSeconds,
    endSeconds,
    exporting = false,
    previewing = false,
    onPreview,
  } = props;
  const overlayId = useId();
  const snapPoints = useSheetSnapPoints("86%");
  // The last button clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const keyboardVisible = useKeyboardVisible();
  // Landscape puts four buttons in one row so the footer stays short. The
  // width check keeps this off small portrait phones when the keyboard
  // makes the window shorter than it is wide.
  const compactFooter = windowWidth >= 560 && windowHeight < 520;
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const noteY = useRef(0);
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);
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
        pressBehavior="none"
      />
    ),
    [],
  );

  const length =
    endSeconds != null ? Math.max(0, endSeconds - startSeconds) : null;
  // Both ways of keeping the moment need a finished range: there has to be
  // an end before there is anything to save or to cut.
  const canKeep = endSeconds != null && !exporting;
  const canExport = canKeep;
  // No end yet means the recording is still running: it can be hidden and
  // left to run, and it has not finished, so it cannot be exported.
  const recording = endSeconds == null;

  const previewButton = (
    <Button
      variant="outline"
      className={compactFooter ? "flex-1 min-h-11 px-1" : "flex-1 min-h-11"}
      onPress={onPreview}
      disabled={endSeconds == null || exporting}
      accessibilityLabel={
        previewing ? "Stop the preview" : "Preview the moment"
      }
    >
      <Text className="text-[15px] leading-[22px] font-semibold">
        {previewing ? "Stop" : "Preview"}
      </Text>
      <Icon
        as={previewing ? RotateCcw : Play}
        size={14}
        className="text-foreground"
      />
    </Button>
  );
  return {
    overlayId,
    snapPoints,
    sheetBottom,
    keyboardVisible,
    compactFooter,
    scrollRef,
    noteY,
    renderBackdrop,
    length,
    canKeep,
    canExport,
    recording,
    previewButton,
  };
};

export const useMomentSheetStatePart = MomentSheetStatePart;
