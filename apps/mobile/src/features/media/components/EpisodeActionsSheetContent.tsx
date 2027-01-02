import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { useEpisodeActionsSheetState } from "@/features/media/components/EpisodeActionsSheetState";

interface EpisodeActionsSheetContentProps {
  state: ReturnType<typeof useEpisodeActionsSheetState>;
}

export const EpisodeActionsSheetContent = ({
  state,
}: EpisodeActionsSheetContentProps) => {
  const {
    actionsBlock,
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
      enablePanDownToClose
      onDismiss={onClose}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 4,
          paddingBottom: sheetBottom + 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {details}
        {actionsBlock ? (
          <View className="mt-5 gap-2.5">{actionsBlock}</View>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};
