import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { ListFilterIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { ClipsFilterButtonContentPart2 } from "@/features/clips/components/ClipsFilterButtonContentPart2";
import type { useClipsFilterButtonState } from "@/features/clips/components/ClipsFilterButtonState";
import {
  Chip,
  Section,
} from "@/features/clips/components/ClipsFilterButtonState";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface ClipsFilterButtonContentProps {
  state: ReturnType<typeof useClipsFilterButtonState>;
}

export const ClipsFilterButtonContent = ({
  state,
}: ClipsFilterButtonContentProps) => {
  const {
    appliedCount,
    bottomSheetRef,
    categories,
    colors,
    draft,
    draftCount,
    handleApply,
    handleOpenPress,
    overlayId,
    renderBackdrop,
    setDraft,
    sheetBottom,
    snapPoints,
  } = state;
  return (
    <View>
      <View>
        <HelpTouchable
          help={HELP.filterClips}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter clips"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        {appliedCount > 0 && (
          <View className="absolute -top-1 -right-1 bg-primary rounded-md size-4 items-center justify-center">
            <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
              {appliedCount}
            </Text>
          </View>
        )}
      </View>

      <BottomSheetModal
        ref={bottomSheetRef}
        stackBehavior="push"
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
      >
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <ClipsFilterButtonContentPart2 state={state} />

            <Section label="Category">
              <View className="flex-row flex-wrap gap-2">
                <Chip
                  label="All"
                  selected={draft.categoryId === null}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, categoryId: null }))
                  }
                />
                {categories.map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    selected={draft.categoryId === category.id}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        categoryId: category.id,
                      }))
                    }
                  />
                ))}
              </View>
            </Section>
          </BottomSheetScrollView>
          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <SheetCloseButton
              className="flex-1"
              onPress={() => bottomSheetRef.current?.dismiss()}
            />
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 flex-[1.5] bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                {draftCount > 0
                  ? `Apply ${draftCount} filter${draftCount > 1 ? "s" : ""}`
                  : "Apply"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
