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
 * A confirmation in a bottom sheet: a title, a message, and the choices in a
 * row pinned to the bottom. A normal choice is on the right and wider than the
 * other choice. With a destructive action, the choice that is not the
 * confirmation is wider on the left, and the destructive confirmation is the
 * smaller, dimmed button on the right.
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

  const destructiveActions = actions.filter(
    (action) => action.variant === "destructive",
  );
  const otherActions = actions.filter(
    (action) => action.variant !== "destructive",
  );
  const outlineActions = otherActions.filter(
    (action) => action.variant === "outline" || action.variant === "secondary",
  );
  const primaryActions = otherActions.filter(
    (action) => action.variant !== "outline" && action.variant !== "secondary",
  );
  const hasDestructive = destructiveActions.length > 0;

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

  const renderAction = (action: ConfirmSheetAction, flexClass: string) => (
    <Button
      key={action.label}
      variant={action.variant ?? "default"}
      className={`${flexClass} min-h-12 rounded-md`}
      onPress={() => {
        onOpenChange(false);
        action.onPress();
      }}
    >
      <Text>{action.label}</Text>
    </Button>
  );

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
        <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
          {hasDestructive ? (
            <>
              {otherActions.map((action) => renderAction(action, "flex-[1.5]"))}
              {destructiveActions.map((action) =>
                renderAction(action, "flex-1"),
              )}
            </>
          ) : (
            <>
              {outlineActions.map((action) => renderAction(action, "flex-1"))}
              {primaryActions.map((action) =>
                renderAction(action, "flex-[1.5]"),
              )}
            </>
          )}
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
