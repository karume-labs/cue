import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { ClipEditSheetContentPart2 } from "@/features/clips/ClipEditSheetContentPart2";
import type { useClipEditSheetState } from "@/features/clips/ClipEditSheetState";

interface ClipEditSheetContentProps {
  state: ReturnType<typeof useClipEditSheetState>;
}

export const ClipEditSheetContent = ({ state }: ClipEditSheetContentProps) => {
  const {
    clip,
    colors,
    compactFooter,
    handleDismiss,
    isPhoto,
    keepButton,
    keyboardVisible,
    onClose,
    photoButton,
    previewButton,
    renderBackdrop,
    saveButton,
    scrollRef,
    sheetBottom,
    sheetRef,
    snapPoints,
  } = state;
  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      enablePanDownToClose
      onDismiss={() => {
        handleDismiss();
        onClose();
      }}
    >
      <View
        style={{
          flex: 1,
          paddingBottom: keyboardVisible ? 8 : sheetBottom,
        }}
      >
        <BottomSheetScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 4,
            paddingBottom: keyboardVisible ? 8 : 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <ClipEditSheetContentPart2 state={state} />
        </BottomSheetScrollView>

        {clip ? (
          <View
            className={`border-t border-border/40 px-5 ${
              keyboardVisible || compactFooter ? "pt-2" : "pt-3"
            }`}
          >
            {compactFooter ? (
              <View className="flex-row gap-2">
                {!isPhoto && photoButton}
                {!isPhoto && keepButton}
                {previewButton}
                {saveButton}
              </View>
            ) : (
              <View className={keyboardVisible ? "gap-1.5" : "gap-2"}>
                <View className="flex-row gap-2">
                  {previewButton}
                  {saveButton}
                </View>

                {/* All four actions stay reachable while typing. The scroll area
                    gives the room, and the note scrolls into view. */}
                {!isPhoto && (
                  <View className="flex-row gap-2">
                    {photoButton}
                    {keepButton}
                  </View>
                )}
              </View>
            )}
            <View
              className={compactFooter || keyboardVisible ? "mt-1.5" : "mt-2"}
            >
              <SheetCloseButton onPress={handleDismiss} />
            </View>
          </View>
        ) : null}
      </View>
    </BottomSheetModal>
  );
};
