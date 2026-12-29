import { ListFilterIcon } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { EpisodesSearchToolbarContentPart2 } from "@/features/media/components/EpisodesSearchToolbarContentPart2";
import type { useEpisodesSearchToolbarState } from "@/features/media/components/EpisodesSearchToolbarState";
import { SearchField } from "@/features/search/SearchField";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface EpisodesSearchToolbarContentProps {
  state: ReturnType<typeof useEpisodesSearchToolbarState>;
}

export const EpisodesSearchToolbarContent = ({
  state,
}: EpisodesSearchToolbarContentProps) => {
  const {
    appliedCount,
    bottomSheetRef,
    colors,
    handleOpenPress,
    onSearchChange,
    overlayId,
    renderBackdrop,
    searchQuery,
    snapPoints,
  } = state;
  return (
    <View className="flex-row items-center gap-3 mb-2">
      <SearchField
        value={searchQuery}
        onChangeText={onSearchChange}
        placeholder="Search episodes..."
      />
      <View>
        <HelpTouchable
          help={HELP.filterEpisodes}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter episodes"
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
        <EpisodesSearchToolbarContentPart2 state={state} />
      </BottomSheetModal>
    </View>
  );
};
