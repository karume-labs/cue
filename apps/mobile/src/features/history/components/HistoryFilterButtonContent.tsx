import { ListFilterIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { HistoryFilterButtonContentPart2 } from "@/features/history/components/HistoryFilterButtonContentPart2";
import type { useHistoryFilterButtonState } from "@/features/history/components/HistoryFilterButtonState";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface HistoryFilterButtonContentProps {
  state: ReturnType<typeof useHistoryFilterButtonState>;
}

export const HistoryFilterButtonContent = ({
  state,
}: HistoryFilterButtonContentProps) => {
  const {
    appliedCount,
    bottomSheetRef,
    colors,
    draftCount,
    handleApply,
    handleOpenPress,
    overlayId,
    renderBackdrop,
    sheetBottom,
    snapPoints,
  } = state;
  return (
    <View>
      <View>
        <HelpTouchable
          help={HELP.filterHistory}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter watch history"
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
          <HistoryFilterButtonContentPart2 state={state} />
          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <SheetCloseButton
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
