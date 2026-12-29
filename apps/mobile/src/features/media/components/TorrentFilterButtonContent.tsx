import { ListFilterIcon } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { TorrentFilterButtonContentPart2 } from "@/features/media/components/TorrentFilterButtonContentPart2";
import type { useTorrentFilterButtonState } from "@/features/media/components/TorrentFilterButtonState";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface TorrentFilterButtonContentProps {
  state: ReturnType<typeof useTorrentFilterButtonState>;
}

export const TorrentFilterButtonContent = ({
  state,
}: TorrentFilterButtonContentProps) => {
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
        <HelpTouchable
          help={HELP.filterSources}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter sources"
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
        <TorrentFilterButtonContentPart2 state={state} />
      </BottomSheetModal>
    </View>
  );
};
