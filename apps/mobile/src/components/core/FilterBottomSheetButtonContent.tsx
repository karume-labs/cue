import { ListFilterIcon } from "lucide-react-native";
import { View } from "react-native";
import { FilterBottomSheetButtonContentPart2 } from "@/components/core/FilterBottomSheetButtonContentPart2";
import type { useFilterBottomSheetButtonState } from "@/components/core/FilterBottomSheetButtonState";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface FilterBottomSheetButtonContentProps {
  state: ReturnType<typeof useFilterBottomSheetButtonState>;
}

export const FilterBottomSheetButtonContent = ({
  state,
}: FilterBottomSheetButtonContentProps) => {
  const {
    appliedCount,
    bottomSheetRef,
    colors,
    handleOpenPress,
    overlayId,
    renderBackdrop,
    snapPoints,
  } = state;
  return (
    <View>
      <View>
        <Button
          help={HELP.filterCatalog}
          onPress={handleOpenPress}
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </Button>
        {appliedCount > 0 && (
          <View className="absolute -top-1 -right-1 bg-primary rounded-md size-4 items-center justify-center">
            <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
              {appliedCount}
            </Text>
          </View>
        )}
      </View>

      <BottomSheetModal
        ref={bottomSheetRef}
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{
          backgroundColor: colors.border,
        }}
      >
        <FilterBottomSheetButtonContentPart2 state={state} />
      </BottomSheetModal>
    </View>
  );
};
