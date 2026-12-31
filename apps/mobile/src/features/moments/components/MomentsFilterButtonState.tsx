import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback } from "react";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Text } from "@/components/ui/Text";
import type { MomentsFilterButtonProps } from "@/features/moments/components/moments-filter-button-types";
import { useMomentsFilterButtonStatePart } from "@/features/moments/components/use-moments-filter-button-state-part";

export type {
  Draft,
  MomentKindFilter,
  MomentOriginFilter,
  MomentsFilterButtonProps,
} from "@/features/moments/components/moments-filter-button-types";

// Filter icon for the Moments search bar: likes and categories in one
// bottom sheet, the same way the home filter works.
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

export const MomentsFilterButtonState = (props: MomentsFilterButtonProps) => {
  const { categories } = props;
  const useMomentsFilterButtonStatePartResult =
    useMomentsFilterButtonStatePart(props);
  const { colors, sheetBottom, bottomSheetRef } =
    useMomentsFilterButtonStatePartResult;
  const { overlayId, snapPoints, draft } =
    useMomentsFilterButtonStatePartResult;
  const { setDraft, appliedCount, draftCount } =
    useMomentsFilterButtonStatePartResult;
  const { handleOpenPress, handleApply, handleReset } =
    useMomentsFilterButtonStatePartResult;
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
    categories,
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
  };
};

export const useMomentsFilterButtonState = MomentsFilterButtonState;
