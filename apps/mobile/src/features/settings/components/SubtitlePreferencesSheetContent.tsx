import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import {
  dismissSheet,
  SheetCloseButton,
} from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { SubtitlePreferencesSheetContentPart2 } from "@/features/settings/components/SubtitlePreferencesSheetContentPart2";
import { SubtitlePreferencesSheetContentPart3 } from "@/features/settings/components/SubtitlePreferencesSheetContentPart3";
import type { useSubtitlePreferencesSheetState } from "@/features/settings/components/SubtitlePreferencesSheetState";
import { SHADOW, withAlpha } from "@/lib/colors";

interface SubtitlePreferencesSheetContentProps {
  state: ReturnType<typeof useSubtitlePreferencesSheetState>;
}

export const SubtitlePreferencesSheetContent = ({
  state,
}: SubtitlePreferencesSheetContentProps) => {
  const {
    colors,
    onOpenChange,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
    subtitlePrefs,
  } = state;
  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
      onChange={(index) => onOpenChange?.(index >= 0)}
      onDismiss={() => onOpenChange?.(false)}
    >
      <View style={{ flex: 1 }}>
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 16,
            paddingBottom: 16,
          }}
        >
          <SubtitlePreferencesSheetContentPart3 state={state} />

          {/* Background Section */}
          <SubtitlePreferencesSheetContentPart2 state={state} />

          {/* Preview Section */}
          <View className="mt-auto items-center justify-center p-6 bg-background/50 border border-border/50 rounded-md">
            <Text
              style={{
                fontSize: subtitlePrefs.fontSize,
                color: subtitlePrefs.color,
                fontFamily: "Inter",
                fontWeight: "500",
                textShadowColor: withAlpha(SHADOW, 0.75),
                textShadowOffset: { width: 2, height: 2 },
                textShadowRadius: 2,
                backgroundColor: withAlpha(
                  SHADOW,
                  subtitlePrefs.backgroundOpacity,
                ),
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 4,
                overflow: "hidden",
              }}
            >
              This is how subtitles will look.
            </Text>
          </View>
        </BottomSheetScrollView>
        <View
          style={{ paddingBottom: sheetBottom }}
          className="border-t border-border/40 px-6 pt-3"
        >
          <SheetCloseButton onPress={() => dismissSheet(ref)} />
        </View>
      </View>
    </BottomSheetModal>
  );
};
