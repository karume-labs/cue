import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type React from "react";
import { useCallback } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import { useThemeColors } from "@/lib/useThemeColors";

interface ConfirmSheetAction {
  label: string;
  onPress: () => void;
  variant?: "default" | "destructive" | "outline" | "secondary";
}

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  message: string;
  actions: ConfirmSheetAction[];
  onOpenChange: (open: boolean) => void;
}

/**
 * A confirmation in a bottom sheet: a title, a message, and the choices
 * stacked vertically so the last one always clears the phone's bottom bar.
 * The primary action (anything that is not an outline) always sits on top;
 * outline actions like Cancel follow it.
 */
export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  open,
  title,
  message,
  actions,
  onOpenChange,
}) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  // A tip waits while this sheet is up: two layers never stack.
  useOverlayRegistration(open);
  const orderedActions = [...actions].sort(
    (a, b) => Number(a.variant === "outline") - Number(b.variant === "outline"),
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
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
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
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
          {orderedActions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant ?? "default"}
              onPress={() => {
                onOpenChange(false);
                action.onPress();
              }}
            >
              <Text>{action.label}</Text>
            </Button>
          ))}
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
