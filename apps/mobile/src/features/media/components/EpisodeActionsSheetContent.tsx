import { BottomSheetScrollView, BottomSheetView } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  dismissSheet,
  SheetCloseButton,
} from "@/components/ui/SheetCloseButton";
import type { useEpisodeActionsSheetState } from "@/features/media/components/EpisodeActionsSheetState";

interface EpisodeActionsSheetContentProps {
  state: ReturnType<typeof useEpisodeActionsSheetState>;
}

export const EpisodeActionsSheetContent = ({
  state,
}: EpisodeActionsSheetContentProps) => {
  const {
    actionsBlock,
    actionsInScroll,
    colors,
    details,
    onClose,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
  } = state;
  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
      onDismiss={onClose}
    >
      {actionsInScroll ? (
        // A plain view keeps the scroll view active inside the sheet.
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 16,
            }}
          >
            {details}
            {actionsBlock}
            <View className="mt-2">
              <SheetCloseButton onPress={() => dismissSheet(ref)} />
            </View>
          </BottomSheetScrollView>
        </View>
      ) : (
        <BottomSheetView style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 12,
            }}
          >
            {details}
          </BottomSheetScrollView>
          {actionsBlock}
          <View className="px-6 pt-2">
            <SheetCloseButton onPress={() => dismissSheet(ref)} />
          </View>
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
};
