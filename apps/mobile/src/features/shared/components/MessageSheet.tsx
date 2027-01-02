import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type React from "react";
import { useCallback } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";

interface MessageSheetProps {
  open: boolean;
  title: string;
  message: string;
  onOpenChange: (open: boolean) => void;
  actionLabel?: string;
  /** Optional action that runs after the sheet closes. */
  onAction?: () => void;
}

/**
 * A single-action message in a bottom sheet: a title, a message, and one
 * acknowledgement button.
 */
export const MessageSheet: React.FC<MessageSheetProps> = ({
  open,
  title,
  message,
  onOpenChange,
  actionLabel = "OK",
  onAction,
}) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  // A tip waits while this sheet is up: two layers never stack.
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

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      enablePanDownToClose={false}
      onDismiss={() => {
        handleDismiss();
        onOpenChange(false);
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
        <View className="mt-6 gap-2">
          {onAction ? (
            <Button variant="outline" onPress={() => onOpenChange(false)}>
              <Text>Close</Text>
            </Button>
          ) : null}
          <Button
            onPress={() => {
              onOpenChange(false);
              onAction?.();
            }}
          >
            <Text>{actionLabel}</Text>
          </Button>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
