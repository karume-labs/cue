import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Pencil, Plus, Trash2, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { PLACEHOLDER } from "@/lib/colors";
import { useOverlayRegistration } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useControlledSheet } from "@/lib/useControlledSheet";
import { useThemeColors } from "@/lib/useThemeColors";
import { useCategoriesStore } from "@/stores/categoriesStore";

interface CategorySheetProps {
  visible: boolean;
  /** The category the item has now, so the row shows a check. */
  selectedId?: string;
  onSelect: (categoryId: string | null) => void;
  onClose: () => void;
}

// One panel for two jobs: give a clip a category, and keep the
// list of categories (add, rename, remove). Rows pick a category; the pencil
// turns the panel into the editor.
const CategorySheet: React.FC<CategorySheetProps> = ({
  visible,
  selectedId,
  onSelect,
  onClose,
}) => {
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const { height } = useWindowDimensions();
  const { sheetRef, handleDismiss } = useControlledSheet(visible);
  const categories = useCategoriesStore((store) => store.categories);
  const addCategory = useCategoriesStore((store) => store.addCategory);
  const renameCategory = useCategoriesStore((store) => store.renameCategory);
  const removeCategory = useCategoriesStore((store) => store.removeCategory);
  useOverlayRegistration(visible);
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  // A category takes its tag off every moment, so removing one asks first.
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    if (!visible) {
      setEditing(false);
      setNewName("");
      setDraft({});
      setPendingDelete(null);
    }
  }, [visible]);

  const create = () => {
    const entry = addCategory(newName);
    setNewName("");
    if (entry) onSelect(entry.id);
  };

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
    <>
      <BottomSheetModal
        ref={sheetRef}
        stackBehavior="push"
        enableDynamicSizing
        maxDynamicContentSize={height * 0.75}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        keyboardBehavior="interactive"
        enablePanDownToClose
        onDismiss={() => {
          handleDismiss();
          onClose();
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: sheetBottom,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-foreground font-bold text-[17px] leading-[24px]">
              {editing ? "Edit categories" : "Category"}
            </Text>
            <View className="flex-row items-center gap-3">
              <HelpTouchable
                help={HELP.categoryEdit(editing)}
                onPress={() => setEditing((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={
                  editing ? "Done editing categories" : "Edit categories"
                }
                className="size-9 items-center justify-center rounded-xs bg-muted"
              >
                <Icon
                  as={editing ? Plus : Pencil}
                  size={16}
                  className="text-foreground"
                />
              </HelpTouchable>
              <TouchableOpacity
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                className="size-9 items-center justify-center rounded-xs bg-muted"
              >
                <Icon as={X} size={16} className="text-foreground" />
              </TouchableOpacity>
            </View>
          </View>

          {!editing && (
            <TouchableOpacity
              onPress={() => onSelect(null)}
              accessibilityRole="button"
              accessibilityLabel="No category"
              className="flex-row items-center justify-between py-3 border-b border-border/40"
            >
              <Text className="text-foreground text-[15px] leading-[22px]">
                No category
              </Text>
              {!selectedId && (
                <Text className="text-primary text-[13px] leading-[18px] font-bold">
                  Current
                </Text>
              )}
            </TouchableOpacity>
          )}

          {categories.map((category) => (
            <View
              key={category.id}
              className="flex-row items-center gap-3 py-2 border-b border-border/40"
            >
              {editing ? (
                <TextInput
                  value={draft[category.id] ?? category.name}
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, [category.id]: text }))
                  }
                  onEndEditing={() =>
                    renameCategory(
                      category.id,
                      draft[category.id] ?? category.name,
                    )
                  }
                  onSubmitEditing={() =>
                    renameCategory(
                      category.id,
                      draft[category.id] ?? category.name,
                    )
                  }
                  accessibilityLabel={`Rename ${category.name}`}
                  selectionColor={colors.primary}
                  cursorColor={colors.primary}
                  className="flex-1 h-10 rounded-xs bg-muted border border-border/60 px-3 text-foreground text-[15px] leading-[22px]"
                  placeholderTextColor={PLACEHOLDER}
                />
              ) : (
                <TouchableOpacity
                  onPress={() => onSelect(category.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use category ${category.name}`}
                  className="flex-1 py-2"
                >
                  <Text className="text-foreground text-[15px] leading-[22px]">
                    {category.name}
                  </Text>
                </TouchableOpacity>
              )}
              {editing && (
                <HelpTouchable
                  help={HELP.categoryDelete}
                  onPress={() =>
                    setPendingDelete({ id: category.id, name: category.name })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Delete category ${category.name}`}
                  className="size-9 items-center justify-center rounded-xs bg-muted"
                >
                  <Icon
                    as={Trash2}
                    size={16}
                    className="text-muted-foreground"
                  />
                </HelpTouchable>
              )}
              {!editing && selectedId === category.id && (
                <Text className="text-primary text-[13px] leading-[18px] font-bold">
                  Current
                </Text>
              )}
            </View>
          ))}

          {categories.length === 0 && (
            <Text className="text-muted-foreground text-[13px] leading-[18px] py-4">
              No categories yet. Type a name below to make the first one.
            </Text>
          )}

          <View className="flex-row items-center gap-2 mt-4">
            <TextInput
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={create}
              placeholder="New category name"
              placeholderTextColor={PLACEHOLDER}
              accessibilityLabel="New category name"
              selectionColor={colors.primary}
              cursorColor={colors.primary}
              className="flex-1 h-11 rounded-xs bg-muted border border-border/60 px-3 text-foreground text-[15px] leading-[22px]"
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
        </BottomSheetScrollView>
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

export default CategorySheet;
