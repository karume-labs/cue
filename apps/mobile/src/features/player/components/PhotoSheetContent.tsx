import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { PhotoSheetContentPart5 } from "@/features/player/components/PhotoSheetContentPart5";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import { BORDER, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface PhotoSheetContentProps {
  state: ReturnType<typeof usePhotoSheetState>;
}

export const PhotoSheetContent = ({ state }: PhotoSheetContentProps) => {
  const {
    backgroundOpacity,
    color,
    exporting,
    fontSize,
    onClose,
    onSave,
    overlayId,
    position,
    renderBackdrop,
    selectedLines,
    sheetBottom,
    sheetRef,
    snapPoints,
  } = state;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER }}
      handleIndicatorStyle={{ backgroundColor: BORDER }}
      enablePanDownToClose={false}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      onDismiss={onClose}
      onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
    >
      <View style={{ flex: 1, paddingBottom: sheetBottom }}>
        <PhotoSheetContentPart5 state={state} />
        <View className="flex-row items-stretch gap-3 border-t border-border/40 px-5 pt-3">
          <SheetCloseButton
            className="flex-1"
            onPress={() => sheetRef.current?.dismiss()}
          />
          <Button
            onPress={() =>
              onSave({
                lines: selectedLines,
                fontSize,
                color,
                backgroundOpacity,
                position,
              })
            }
            loading={exporting}
            disabled={exporting}
            accessibilityLabel="Save the photo"
            className="flex-[1.5] min-h-12 rounded-md"
          >
            <Text className="text-[16px] leading-[22px] font-bold">
              Save photo
            </Text>
          </Button>
        </View>
      </View>
    </BottomSheetModal>
  );
};
