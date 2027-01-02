import { Trash2 } from "lucide-react-native";
import { useState } from "react";
import { TextInput, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { useCategorySheetState } from "@/features/moments/CategorySheetState";
import { isPredefinedCategory } from "@/features/moments/predefined-categories";
import { PLACEHOLDER } from "@/lib/colors";
import { useSelectionForeground } from "@/lib/use-selection-foreground";

interface CategorySheetContentPart2Props {
  state: ReturnType<typeof useCategorySheetState>;
}

export const CategorySheetContentPart2 = ({
  state,
}: CategorySheetContentPart2Props) => {
  const {
    categories,
    colors,
    draft,
    editing,
    focusedRowY,
    onSelect,
    renameCategory,
    rowY,
    selectedId,
    setDraft,
    setPendingDelete,
    sticky,
  } = state;
  const selectionHandlers = useSelectionForeground();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  return (
    <>
      {categories.map((category) => {
        const preset = isPredefinedCategory(category.id);
        return (
          <StickyActiveItem
            key={category.id}
            list={sticky}
            active={!editing && selectedId === category.id}
            onLayout={(event) => {
              rowY.current[category.id] = event.nativeEvent.layout.y;
            }}
          >
            <View className="flex-row items-center gap-3 py-2 border-b border-border/40">
              {editing && !preset ? (
                <TextInput
                  value={draft[category.id] ?? category.name}
                  onChangeText={(text) =>
                    setDraft((prev) => ({ ...prev, [category.id]: text }))
                  }
                  onFocus={() => {
                    focusedRowY.current = rowY.current[category.id] ?? 0;
                    setFocusedId(category.id);
                  }}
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
                  onBlur={(event) => {
                    setFocusedId((current) =>
                      current === category.id ? null : current,
                    );
                    selectionHandlers.onBlur(event);
                  }}
                  onSelectionChange={selectionHandlers.onSelectionChange}
                  className={`flex-1 h-10 rounded-xs bg-muted border ${focusedId === category.id ? "border-primary" : "border-border/60"} px-3 text-foreground text-[15px] leading-[22px]`}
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
              {editing && !preset && (
                <HelpTouchable
                  help={HELP.categoryDelete}
                  onPress={() =>
                    setPendingDelete({
                      id: category.id,
                      name: category.name,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Delete category ${category.name}`}
                  className="size-9 items-center justify-center rounded-xs border border-primary/20 bg-primary/10"
                >
                  <Icon as={Trash2} size={15} className="text-primary/70" />
                </HelpTouchable>
              )}
              {!editing && selectedId === category.id && (
                <Text className="text-primary text-[13px] leading-[18px] font-bold">
                  Current
                </Text>
              )}
            </View>
          </StickyActiveItem>
        );
      })}

      {categories.length === 0 && (
        <Text className="text-muted-foreground text-[13px] leading-[18px] py-4">
          No categories yet. Type a name below to make the first one.
        </Text>
      )}
    </>
  );
};
