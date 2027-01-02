import {
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { MomentSheetContentPart2 } from "@/features/player/components/MomentSheetContentPart2";
import type { useMomentSheetState } from "@/features/player/components/MomentSheetState";
import { PLACEHOLDER, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useInputFocus } from "@/lib/use-input-focus";
import { useSelectionForeground } from "@/lib/use-selection-foreground";
import { useThemeColors } from "@/lib/use-theme-colors";

interface MomentSheetContentProps {
  state: ReturnType<typeof useMomentSheetState>;
}

export const MomentSheetContent = ({ state }: MomentSheetContentProps) => {
  const {
    compactFooter,
    keepButton,
    keyboardVisible,
    message,
    note,
    noteY,
    onCancel,
    onClose,
    onNoteChange,
    overlayId,
    photoButton,
    previewButton,
    ref,
    renderBackdrop,
    saveButton,
    scrollRef,
    sheetBottom,
    snapPoints,
  } = state;
  const colors = useThemeColors();
  const selectionHandlers = useSelectionForeground();
  const focusHandlers = useInputFocus(undefined, selectionHandlers.onBlur);
  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER }}
      enablePanDownToClose={false}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      onDismiss={onClose}
      onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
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
          <MomentSheetContentPart2 state={state} />

          {/* The note sits directly under the range, so it is never far below
              the controls when the keyboard opens. */}
          <BottomSheetTextInput
            value={note}
            onChangeText={onNoteChange}
            onLayout={(event) => {
              noteY.current = event.nativeEvent.layout.y;
            }}
            placeholder="What happens here?"
            placeholderTextColor={PLACEHOLDER}
            multiline
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            onFocus={focusHandlers.onFocus}
            onBlur={focusHandlers.onBlur}
            onSelectionChange={selectionHandlers.onSelectionChange}
            className={`mt-3 bg-muted border ${focusHandlers.focused ? "border-primary" : "border-border/60"} rounded-md px-3 py-2 text-foreground text-[15px] leading-[22px] min-h-20`}
            style={{ textAlignVertical: "top" }}
            accessibilityLabel="Moment note"
          />

          {message && (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px] mt-2 text-center"
              accessibilityLiveRegion="polite"
            >
              {message}
            </Text>
          )}
        </BottomSheetScrollView>

        <View
          className={`border-t border-border/40 px-5 ${
            keyboardVisible ? "pt-2" : "pt-3"
          }`}
        >
          {compactFooter ? (
            <View className="flex-row gap-2">
              {photoButton}
              {keepButton}
              {previewButton}
              {saveButton}
            </View>
          ) : (
            <View className={keyboardVisible ? "gap-1.5" : "gap-2"}>
              <View className="flex-row gap-2">
                {previewButton}
                {saveButton}
              </View>
              {/* All four actions stay reachable while typing. The scroll
                    area gives the room, and the note scrolls into view. */}
              <View className="flex-row gap-2">
                {photoButton}
                {keepButton}
              </View>
            </View>
          )}
          <View className="mt-2">
            <SheetCloseButton onPress={onCancel} />
          </View>
        </View>
      </View>
    </BottomSheetModal>
  );
};
