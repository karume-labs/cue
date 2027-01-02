import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import { CarouselTray } from "@/features/photo-carousel/CarouselTray";
import { PhotoSheetContentPart5 } from "@/features/player/components/PhotoSheetContentPart5";
import type { usePhotoSheetState } from "@/features/player/components/PhotoSheetState";
import { POPOVER } from "@/lib/colors";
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
    onAddToCarousel,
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
  const options = {
    lines: selectedLines,
    fontSize,
    color,
    backgroundOpacity,
    position,
  };
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER }}
      enablePanDownToClose={false}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      onDismiss={onClose}
      onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
    >
      <View style={{ flex: 1, paddingBottom: sheetBottom }}>
        <PhotoSheetContentPart5 state={state} />
        <CarouselTray />
        <View className="gap-2 border-t border-border/40 px-5 pt-3">
          {onAddToCarousel ? (
            <View className="flex-row items-stretch gap-2">
              <SheetCloseButton
                label="Cancel"
                className="flex-1 px-2"
                onPress={() => sheetRef.current?.dismiss()}
              />
              <Button
                variant="outline"
                help={HELP.carouselAdd}
                className="flex-1 min-h-12 rounded-md px-2"
                disabled={exporting}
                onPress={() => onAddToCarousel(options)}
              >
                <Text
                  numberOfLines={1}
                  className="text-[14px] leading-[20px] font-semibold text-foreground"
                >
                  Add to carousel
                </Text>
              </Button>
            </View>
          ) : null}
          <View className="flex-row items-stretch gap-2">
            {!onAddToCarousel ? (
              <SheetCloseButton
                label="Cancel"
                className="flex-1 px-2"
                onPress={() => sheetRef.current?.dismiss()}
              />
            ) : null}
            <Button
              onPress={() => onSave(options)}
              loading={exporting}
              disabled={exporting}
              accessibilityLabel="Save the photo"
              className={
                onAddToCarousel
                  ? "flex-1 min-h-12 rounded-md"
                  : "flex-[1.5] min-h-12 rounded-md"
              }
            >
              <Text className="text-[16px] leading-[22px] font-bold">
                Save photo
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </BottomSheetModal>
  );
};
