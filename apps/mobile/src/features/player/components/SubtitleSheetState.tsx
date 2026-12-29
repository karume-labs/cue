import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { Check } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { useCallback, useEffect, useId } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import { BACKGROUND } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";

export interface SubtitleTrackOption {
  id: string;
  label: string;
  detail?: string;
}

export interface SubtitleSheetProps {
  tracks: SubtitleTrackOption[];
  selectedTrackId: string;
  onSelectTrack: (id: string) => void;
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  delay: number;
  onChangeDelay: (delay: number) => void;
  /** Percent of the screen height, measured from the bottom edge. */
  position: number;
  onChangePosition: (position: number) => void;
  /** Auto-fetch state, e.g. "No subtitles found for this title" (E2). */
  statusText?: string | null;
}

export const IconCheck = () => (
  <View className="bg-primary rounded-md size-5 items-center justify-center">
    <Check size={13} color={BACKGROUND} strokeWidth={3} />
  </View>
);

export const SubtitleSheetState = (
  {
    tracks,
    selectedTrackId,
    onSelectTrack,
    enabled,
    onToggleEnabled,
    delay,
    onChangeDelay,
    position,
    onChangePosition,
    statusText,
  }: SubtitleSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const overlayId = useId();
  // The last block clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  // The chosen track stays in view while the sheet scrolls.
  const sticky = useStickyActiveList("vertical", { surface: "popover" });
  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  // The player runs in landscape, where the sheet is short: this list
  // scrolls inside it, so the Sync Delay row is still reachable.
  const snapPoints = useSheetSnapPoints("78%");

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

  const formatDelay = (seconds: number) =>
    `${seconds > 0 ? "+" : ""}${seconds.toFixed(2)}s`;
  return {
    delay,
    enabled,
    formatDelay,
    onChangeDelay,
    onChangePosition,
    onSelectTrack,
    onToggleEnabled,
    overlayId,
    position,
    ref,
    renderBackdrop,
    selectedTrackId,
    sheetBottom,
    snapPoints,
    statusText,
    sticky,
    tracks,
  };
};

export const useSubtitleSheetState = SubtitleSheetState;
