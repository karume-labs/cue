import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback } from "react";
import { TouchableOpacity, View } from "react-native";
import type { FilterBottomSheetButtonProps } from "@/components/core/filter-bottom-sheet-button-props";
import { useFilterBottomSheetButtonStatePart } from "@/components/core/use-filter-bottom-sheet-button-state-part";
import { Badge } from "@/components/ui/Badge";
import { Text } from "@/components/ui/Text";
import type { DownloadFilter, SortOption } from "@/lib/filtering";

export const GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Drama",
  "Fantasy",
  "History",
  "Science Fiction",
  "Thriller",
  "Romance",
  "War",
];

export const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: "Rating", value: "rating" },
  { label: "Year", value: "year" },
  { label: "Title", value: "title" },
];

export const DOWNLOAD_STATES: { label: string; value: DownloadFilter }[] = [
  { label: "Downloading", value: "downloading" },
  { label: "Complete", value: "complete" },
  { label: "Queued", value: "queued" },
];

export type { FilterBottomSheetButtonProps } from "@/components/core/filter-bottom-sheet-button-props";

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

export const FilterBottomSheetButtonState = (
  props: FilterBottomSheetButtonProps,
) => {
  const useFilterBottomSheetButtonStatePartResult =
    useFilterBottomSheetButtonStatePart(props);
  const { colors, sheetBottom, bottomSheetRef } =
    useFilterBottomSheetButtonStatePartResult;
  const { overlayId, snapPoints, draft } =
    useFilterBottomSheetButtonStatePartResult;
  const { setDraft, appliedCount, draftCount } =
    useFilterBottomSheetButtonStatePartResult;
  const { handleOpenPress, handleApply, handleReset } =
    useFilterBottomSheetButtonStatePartResult;
  const { toggleGenre, toggleDownloadState } =
    useFilterBottomSheetButtonStatePartResult;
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
    handleApply,
    handleOpenPress,
    handleReset,
    overlayId,
    renderBackdrop,
    setDraft,
    sheetBottom,
    snapPoints,
    toggleDownloadState,
    toggleGenre,
  };
};

export const useFilterBottomSheetButtonState = FilterBottomSheetButtonState;
