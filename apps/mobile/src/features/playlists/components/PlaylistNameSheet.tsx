import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";

interface PlaylistNameSheetProps {
  open: boolean;
  title: string;
  defaultName?: string;
  submitLabel?: string;
  onSubmit: (name: string) => void;
  onOpenChange: (open: boolean) => void;
}

// Small text prompt used to name a playlist when saving a multi-select batch
// of episodes from a season pack.
export const PlaylistNameSheet: React.FC<PlaylistNameSheetProps> = ({
  open,
  title,
  defaultName,
  submitLabel,
  onSubmit,
  onOpenChange,
}) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const { sheetRef, handleDismiss } = useControlledSheet(open);
  const [name, setName] = useState(defaultName ?? "");

  useEffect(() => {
    if (open) setName(defaultName ?? "");
  }, [open, defaultName]);

  const confirm = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onOpenChange(false);
    onSubmit(trimmed);
  };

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

  // A tip waits while this sheet is up: two layers never stack.
  useOverlayRegistration(open);
  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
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
          paddingBottom: keyboardVisible ? 8 : sheetBottom,
        }}
      >
        <Text className="text-[22px] leading-[28px] font-bold text-foreground">
          {title}
        </Text>
        <Input
          className="mt-4"
          value={name}
          onChangeText={setName}
          placeholder="Playlist name"
          autoFocus
          onSubmitEditing={confirm}
        />
        <View className="mt-6 flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onPress={() => onOpenChange(false)}
          >
            <Text>Cancel</Text>
          </Button>
          <Button
            className="flex-[1.5]"
            disabled={!name.trim()}
            onPress={confirm}
          >
            <Text>{submitLabel ?? "Save"}</Text>
          </Button>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
