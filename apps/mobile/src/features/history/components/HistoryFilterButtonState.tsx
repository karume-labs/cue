import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback } from "react";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Text } from "@/components/ui/Text";
import type { HistoryFilterButtonProps } from "@/features/history/components/history-filter-button-props";
import { useHistoryFilterButtonStatePart } from "@/features/history/components/use-history-filter-button-state-part";
import type {
  HistoryMediaFilter,
  HistorySort,
  HistoryStatusFilter,
} from "@/features/history/history";

export const MEDIA_TYPES: { label: string; value: HistoryMediaFilter }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "Shows", value: "tv" },
];

export const STATUSES: { label: string; value: HistoryStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "In progress", value: "in_progress" },
  { label: "Watched", value: "watched" },
];

export const SORTS: { label: string; value: HistorySort }[] = [
  { label: "Recently watched", value: "recent" },
  { label: "Title", value: "title" },
  { label: "Progress", value: "progress" },
];

export type { HistoryFilterButtonProps } from "@/features/history/components/history-filter-button-props";

export interface SectionProps {
  label: string;
  children: React.ReactNode;
}

export const Section = ({ label, children }: SectionProps) => (
  <View className="mb-6">
    <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
      {label}
    </Text>
    {children}
  </View>
);

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export const Chip = ({ label, selected, onPress }: ChipProps) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <Badge
      variant={selected ? "default" : "outline"}
      className={
        selected
          ? "min-h-9 px-4 rounded-xs"
          : "min-h-9 px-4 rounded-xs border-border/50"
      }
    >
      <Text className="text-[15px] leading-[22px]">{label}</Text>
    </Badge>
  </TouchableOpacity>
);

export const HistoryFilterButtonState = (props: HistoryFilterButtonProps) => {
  const { genres } = props;
  const useHistoryFilterButtonStatePartResult =
    useHistoryFilterButtonStatePart(props);
  const { colors, sheetBottom, bottomSheetRef } =
    useHistoryFilterButtonStatePartResult;
  const { overlayId, snapPoints, draft } =
    useHistoryFilterButtonStatePartResult;
  const { setDraft, appliedCount, draftCount } =
    useHistoryFilterButtonStatePartResult;
  const { handleOpenPress, handleApply, handleReset } =
    useHistoryFilterButtonStatePartResult;
  const { toggleGenre } = useHistoryFilterButtonStatePartResult;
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
  return {
    appliedCount,
    bottomSheetRef,
    colors,
    draft,
    draftCount,
    genres,
    handleApply,
    handleOpenPress,
    handleReset,
    overlayId,
    renderBackdrop,
    setDraft,
    sheetBottom,
    snapPoints,
    toggleGenre,
  };
};

export const useHistoryFilterButtonState = HistoryFilterButtonState;
