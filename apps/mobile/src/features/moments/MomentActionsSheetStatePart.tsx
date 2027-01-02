import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import type { LucideIcon } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { useCallback, useMemo } from "react";
import { useWindowDimensions } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { episodeLabel } from "@/features/moments/group-by-media";
import type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";
import { momentPhotosOf } from "@/features/moments/moment-photo-uris";
import { formatTime } from "@/lib/format";
import { SHORT_WINDOW_HEIGHT } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const MomentActionsSheetStatePart = (
  props: MomentActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const { moment, onClose } = props;
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const { height: windowHeight } = useWindowDimensions();
  // A short screen cannot fit the stacked actions and a useful part of the
  // moment details. Two buttons per row keep the footer short, and a short
  // landscape screen needs the taller snap point so the footer fits.
  const compact = windowHeight < 760;
  const actionsInScroll = windowHeight < SHORT_WINDOW_HEIGHT;
  const snapPoints = useMemo(
    () => (windowHeight < SHORT_WINDOW_HEIGHT ? ["92%"] : ["60%", "85%"]),
    [windowHeight],
  );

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

  // Run the action, then close the sheet.
  const run = (action?: () => void) => {
    if (!action) return;
    if (typeof ref === "object") ref?.current?.dismiss();
    onClose();
    action();
  };

  const isPhoto = moment?.kind === "photo";
  const photoCount = moment && isPhoto ? momentPhotosOf(moment).length : 0;
  const label = moment ? episodeLabel(moment.season, moment.episode) : "";
  const timing = moment
    ? isPhoto
      ? `${formatTime(moment.startSeconds)} · ${
          photoCount > 1 ? `${photoCount} photos` : "Photo"
        }`
      : `${formatTime(moment.startSeconds)} → ${formatTime(moment.endSeconds)}`
    : "";
  const meta = moment
    ? [label, timing, moment.origin === "shared" ? "From a shared link" : null]
        .filter(Boolean)
        .join(" · ")
    : "";
  const note = moment?.note?.trim();

  const actions: {
    key: string;
    label: string;
    icon: LucideIcon;
    onPress: () => void;
  }[] = [];
  const destructiveActions: typeof actions = [];
  return {
    colors,
    sheetBottom,
    compact,
    actionsInScroll,
    snapPoints,
    renderBackdrop,
    run,
    isPhoto,
    meta,
    note,
    actions,
    destructiveActions,
  };
};

export const useMomentActionsSheetStatePart = MomentActionsSheetStatePart;
