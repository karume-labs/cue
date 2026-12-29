import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import type { useEpisodesSearchToolbarState } from "@/features/media/components/EpisodesSearchToolbarState";
import {
  SORT_KEYS,
  STATUS_OPTIONS,
} from "@/features/media/components/EpisodesSearchToolbarState";
import { SORT_LABELS } from "@/features/media/components/SeasonEpisodesSection";

interface EpisodesSearchToolbarContentPart2Props {
  state: ReturnType<typeof useEpisodesSearchToolbarState>;
}

export const EpisodesSearchToolbarContentPart2 = ({
  state,
}: EpisodesSearchToolbarContentPart2Props) => {
  const {
    appliedCount,
    bottomSheetRef,
    draftSort,
    draftStatus,
    handleApply,
    handleReset,
    setDraftSort,
    setDraftStatus,
    sheetBottom,
  } = state;
  return (
    <View style={{ flex: 1, paddingBottom: sheetBottom }}>
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-6 mt-2">
          <Text variant="title" className="text-foreground">
            Filters
          </Text>
          <TouchableOpacity onPress={handleReset} hitSlop={8}>
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
              Reset
            </Text>
          </TouchableOpacity>
        </View>

        <View className="mb-6">
          <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
            Sort by
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {SORT_KEYS.map((key) => (
              <TouchableOpacity
                key={key}
                onPress={() => setDraftSort(key)}
                activeOpacity={0.7}
              >
                <Badge
                  variant={draftSort === key ? "default" : "outline"}
                  className={
                    draftSort === key
                      ? "min-h-9 px-4 rounded-xs"
                      : "min-h-9 px-4 rounded-xs border-border/50"
                  }
                >
                  <Text className="text-[15px] leading-[22px]">
                    {SORT_LABELS[key]}
                  </Text>
                </Badge>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
            Status
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setDraftStatus(option.value)}
                activeOpacity={0.7}
              >
                <Badge
                  variant={draftStatus === option.value ? "default" : "outline"}
                  className={
                    draftStatus === option.value
                      ? "min-h-9 px-4 rounded-xs"
                      : "min-h-9 px-4 rounded-xs border-border/50"
                  }
                >
                  <Text className="text-[15px] leading-[22px]">
                    {option.label}
                  </Text>
                </Badge>
              </TouchableOpacity>
            ))}
          </View>
        </View>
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
            {appliedCount > 0
              ? `Apply ${appliedCount} filter${appliedCount > 1 ? "s" : ""}`
              : "Apply"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
