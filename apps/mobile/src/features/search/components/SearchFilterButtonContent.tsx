import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { ListFilterIcon } from "lucide-react-native";
import { useCallback } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { SearchFilterButtonContentPart2 } from "@/features/search/components/SearchFilterButtonContentPart2";
import { SearchFilterButtonContentPart3 } from "@/features/search/components/SearchFilterButtonContentPart3";
import type { useSearchFilterButtonState } from "@/features/search/components/use-search-filter-button-state";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface SearchFilterButtonContentProps {
  state: ReturnType<typeof useSearchFilterButtonState>;
}

export const SearchFilterButtonContent = ({
  state,
}: SearchFilterButtonContentProps) => {
  const {
    appliedCount,
    bottomSheetRef,
    colors,
    draftCount,
    handleApply,
    handleOpenPress,
    handleReset,
    overlayId,
    sheetBottom,
    snapPoints,
  } = state;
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
  return (
    <View>
      <View>
        <HelpTouchable
          help={HELP.searchFilters}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Search filters"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </HelpTouchable>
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
        stackBehavior="push"
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
      >
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-row items-center justify-between mb-6 mt-2">
              <Text variant="title" className="text-foreground">
                Search filters
              </Text>
              <TouchableOpacity onPress={handleReset} hitSlop={8}>
                <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
                  Reset
                </Text>
              </TouchableOpacity>
            </View>
            <SearchFilterButtonContentPart2 state={state} />
            <SearchFilterButtonContentPart3 state={state} />
          </BottomSheetScrollView>
          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <SheetCloseButton
              label="Cancel"
              className="flex-1"
              onPress={() => bottomSheetRef.current?.dismiss()}
            />
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 flex-[1.5] bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                {draftCount > 0
                  ? `Apply ${draftCount} filter${draftCount > 1 ? "s" : ""}`
                  : "Apply"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
