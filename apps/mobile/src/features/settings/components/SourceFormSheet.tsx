import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  type BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import type { RefObject } from "react";
import { useCallback } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { SourceFormFields } from "@/features/settings/components/SourceFormFields";
import type { Draft } from "@/features/settings/components/sources-types";
import { BORDER, POPOVER } from "@/lib/colors";
import { useSheetSnapPoints } from "@/lib/responsive";

interface SourceFormSheetProps {
  draft: Draft | null;
  formError: string | null;
  sheetRef: RefObject<BottomSheetModal | null>;
  formScrollRef: RefObject<BottomSheetScrollViewMethods | null>;
  keyboardVisible: boolean;
  sheetBottom: number;
  fieldY: RefObject<Record<string, number>>;
  focusedFieldY: RefObject<number>;
  onChangeDraft: (draft: Draft) => void;
  onPickFile: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDismiss: () => void;
}

export const SourceFormSheet: React.FC<SourceFormSheetProps> = ({
  draft,
  formError,
  sheetRef,
  formScrollRef,
  keyboardVisible,
  sheetBottom,
  fieldY,
  focusedFieldY,
  onChangeDraft,
  onPickFile,
  onSave,
  onCancel,
  onDismiss,
}) => {
  const snapPoints = useSheetSnapPoints("82%");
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
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER }}
      handleIndicatorStyle={{ backgroundColor: BORDER }}
      enablePanDownToClose={false}
      keyboardBehavior="interactive"
      android_keyboardInputMode="adjustResize"
      onDismiss={onDismiss}
    >
      <View
        style={{
          flex: 1,
          paddingBottom: keyboardVisible ? 8 : sheetBottom,
        }}
      >
        {draft && (
          <>
            <BottomSheetScrollView
              ref={formScrollRef}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 8,
                paddingBottom: 16,
              }}
              showsVerticalScrollIndicator={false}
            >
              <SourceFormFields
                draft={draft}
                formError={formError}
                onChangeDraft={onChangeDraft}
                onPickFile={onPickFile}
                fieldY={fieldY}
                focusedFieldY={focusedFieldY}
              />
            </BottomSheetScrollView>
            <View className="flex-row gap-2 border-t border-border/40 px-5 pt-3">
              <Button
                variant="outline"
                className="flex-1"
                onPress={onCancel}
                accessibilityLabel="Cancel"
              >
                <Text>Cancel</Text>
              </Button>
              <Button
                className="flex-[1.5]"
                onPress={onSave}
                accessibilityLabel="Save source"
              >
                <Text className="font-bold">Save</Text>
              </Button>
            </View>
          </>
        )}
      </View>
    </BottomSheetModal>
  );
};
