import { TextInput, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { CategorySheetContentPart3 } from "@/features/moments/CategorySheetContentPart3";
import type { useCategorySheetState } from "@/features/moments/CategorySheetState";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { PLACEHOLDER } from "@/lib/colors";
import { useInputFocus } from "@/lib/use-input-focus";
import { useSelectionForeground } from "@/lib/use-selection-foreground";

interface CategorySheetContentProps {
  state: ReturnType<typeof useCategorySheetState>;
}

export const CategorySheetContent = ({ state }: CategorySheetContentProps) => {
  const {
    colors,
    create,
    focusedRowY,
    handleDismiss,
    keyboardVisible,
    newName,
    onClose,
    pendingDelete,
    removeCategory,
    renderBackdrop,
    setNewName,
    setPendingDelete,
    sheetBottom,
    sheetRef,
    snapPoints,
    sticky,
  } = state;
  const selectionHandlers = useSelectionForeground();
  const focusHandlers = useInputFocus(() => {
    focusedRowY.current = null;
  }, selectionHandlers.onBlur);
  return (
    <>
      <BottomSheetModal
        ref={sheetRef}
        stackBehavior="push"
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        keyboardBehavior="interactive"
        android_keyboardInputMode="adjustResize"
        enablePanDownToClose
        onChange={(index) => {
          if (index >= 0) sticky.reset();
        }}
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
          <CategorySheetContentPart3 state={state} />
          <View className="gap-3 border-t border-border/40 px-6 pt-3">
            <View className="flex-row items-center gap-2">
              <TextInput
                value={newName}
                onChangeText={setNewName}
                onFocus={focusHandlers.onFocus}
                onSubmitEditing={create}
                placeholder="New category name"
                placeholderTextColor={PLACEHOLDER}
                accessibilityLabel="New category name"
                selectionColor={colors.primary}
                cursorColor={colors.primary}
                onBlur={focusHandlers.onBlur}
                onSelectionChange={selectionHandlers.onSelectionChange}
                className={`flex-1 h-11 rounded-xs bg-muted border ${focusHandlers.focused ? "border-primary" : "border-border/60"} px-3 text-foreground text-[15px] leading-[22px]`}
              />
              <TouchableOpacity
                onPress={create}
                disabled={!newName.trim()}
                accessibilityRole="button"
                accessibilityLabel="Add category"
                className={`h-11 px-4 rounded-xs items-center justify-center ${newName.trim() ? "bg-primary" : "bg-muted"}`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-bold ${newName.trim() ? "text-primary-foreground" : "text-muted-foreground"}`}
                >
                  Add
                </Text>
              </TouchableOpacity>
            </View>
            <SheetCloseButton onPress={handleDismiss} />
          </View>
        </View>
      </BottomSheetModal>

      <ConfirmSheet
        open={pendingDelete != null}
        title="Delete category"
        message={`Remove "${pendingDelete?.name ?? ""}"? The moments in it stay, without a category.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (pendingDelete) removeCategory(pendingDelete.id);
              setPendingDelete(null);
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      />
    </>
  );
};
