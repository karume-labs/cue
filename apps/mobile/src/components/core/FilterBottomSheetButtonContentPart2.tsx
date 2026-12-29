import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { TouchableOpacity, View } from "react-native";
import type { useFilterBottomSheetButtonState } from "@/components/core/FilterBottomSheetButtonState";
import {
  Chip,
  DOWNLOAD_STATES,
  GENRES,
  Section,
  SORT_OPTIONS,
} from "@/components/core/FilterBottomSheetButtonState";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";

interface FilterBottomSheetButtonContentPart2Props {
  state: ReturnType<typeof useFilterBottomSheetButtonState>;
}

export const FilterBottomSheetButtonContentPart2 = ({
  state,
}: FilterBottomSheetButtonContentPart2Props) => {
  const {
    bottomSheetRef,
    draft,
    draftCount,
    handleApply,
    handleReset,
    setDraft,
    sheetBottom,
    toggleDownloadState,
    toggleGenre,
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
          <TouchableOpacity onPress={handleReset}>
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
              Reset
            </Text>
          </TouchableOpacity>
        </View>

        <Section label="Availability">
          <View className="flex-row items-center justify-between py-1">
            <Text className="text-foreground/80 text-[15px] leading-[22px]">
              Offline only
            </Text>
            <Switch
              checked={draft.offlineOnly}
              onCheckedChange={(val) =>
                setDraft((p) => ({ ...p, offlineOnly: val }))
              }
            />
          </View>
        </Section>

        <Section label="Sort by">
          <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
            {SORT_OPTIONS.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                selected={draft.sortBy === opt.value}
                onPress={() => setDraft((p) => ({ ...p, sortBy: opt.value }))}
              />
            ))}
          </View>
        </Section>

        <Section label="Download state">
          <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
            {DOWNLOAD_STATES.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                selected={draft.downloadStates.includes(opt.value)}
                onPress={() => toggleDownloadState(opt.value)}
              />
            ))}
          </View>
        </Section>

        <Section label="Genre">
          <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
            {GENRES.map((genre) => (
              <Chip
                key={genre}
                label={genre}
                selected={draft.genres.includes(genre)}
                onPress={() => toggleGenre(genre)}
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
  );
};
