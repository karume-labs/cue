import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { Pencil, Plus, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { CategorySheetContentPart2 } from "@/features/moments/CategorySheetContentPart2";
import type { useCategorySheetState } from "@/features/moments/CategorySheetState";

interface CategorySheetContentPart3Props {
  state: ReturnType<typeof useCategorySheetState>;
}

export const CategorySheetContentPart3 = ({
  state,
}: CategorySheetContentPart3Props) => {
  const {
    editing,
    onClose,
    onSelect,
    scrollRef,
    selectedId,
    setEditing,
    sticky,
    title,
  } = state;
  return (
    <BottomSheetScrollView
      ref={scrollRef}
      {...sticky.scrollProps}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 16,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-foreground font-bold text-[17px] leading-[24px]">
          {editing ? "Edit categories" : title}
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
        <StickyActiveItem list={sticky} active={!selectedId}>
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
        </StickyActiveItem>
      )}

      <CategorySheetContentPart2 state={state} />
    </BottomSheetScrollView>
  );
};
