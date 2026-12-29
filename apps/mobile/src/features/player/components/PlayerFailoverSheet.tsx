import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type React from "react";
import { useCallback } from "react";
import { Linking, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { TORRENTING_GUIDE_URL } from "@/lib/constants";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";

interface PlayerFailoverSheetProps {
  open: boolean;
  title: string;
  message: string;
  canTryNext: boolean;
  exhausted: boolean;
  trying: boolean;
  onTryNext: () => void;
  onChooseSource: () => void;
  onClose: () => void;
}

// A stream source failed. Offer the next healthy source or the source list,
// plus a quiet guide link for people who want to understand why torrents fail.
export const PlayerFailoverSheet: React.FC<PlayerFailoverSheetProps> = ({
  open,
  title,
  message,
  canTryNext,
  exhausted,
  trying,
  onTryNext,
  onChooseSource,
  onClose,
}) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  useOverlayRegistration(open);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="none"
      />
    ),
    [],
  );

  const hint = canTryNext
    ? "Try the next best source, or pick one yourself."
    : exhausted
      ? "Cue could not find another healthy source. Pick a source yourself."
      : "No other healthy source is ready to try. Pick a source yourself.";

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose={false}
      onDismiss={() => {
        handleDismiss();
        onClose();
      }}
    >
      <BottomSheetView
        style={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: sheetBottom,
        }}
      >
        <Text className="text-[22px] leading-[28px] font-bold text-foreground">
          {title}
        </Text>
        <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
          {message}
        </Text>
        <Text className="mt-2 text-[14px] leading-[20px] text-foreground">
          {hint}
        </Text>
        <TouchableOpacity
          onPress={() => {
            void Linking.openURL(TORRENTING_GUIDE_URL).catch(() => {});
          }}
          activeOpacity={0.7}
          accessibilityRole="link"
          accessibilityLabel="Wondering why this title is not playing? Read about torrenting"
          className="mt-3 self-start"
        >
          <Text className="text-[13px] leading-[19px] text-muted-foreground">
            Wondering why this title is not playing?{" "}
            <Text className="font-semibold text-primary">
              Read about torrenting
            </Text>
          </Text>
        </TouchableOpacity>
        <View className="mt-5 border-t border-border/40 pt-4">
          {canTryNext ? (
            <View className="flex-row items-stretch gap-3">
              <Button
                variant="outline"
                className="min-h-12 flex-1 rounded-md"
                onPress={onChooseSource}
              >
                <Text>Pick a source</Text>
              </Button>
              <Button
                className="min-h-12 flex-[1.5] rounded-md"
                loading={trying}
                onPress={onTryNext}
              >
                <Text>Try next best</Text>
              </Button>
            </View>
          ) : (
            <Button className="min-h-12 rounded-md" onPress={onChooseSource}>
              <Text>Pick a source</Text>
            </Button>
          )}
          <SheetCloseButton className="mt-2" onPress={onClose} />
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
