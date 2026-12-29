import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { useHistoryFilterButtonState } from "@/features/history/components/HistoryFilterButtonState";
import {
  Chip,
  MEDIA_TYPES,
  Section,
  SORTS,
  STATUSES,
} from "@/features/history/components/HistoryFilterButtonState";

interface HistoryFilterButtonContentPart2Props {
  state: ReturnType<typeof useHistoryFilterButtonState>;
}

export const HistoryFilterButtonContentPart2 = ({
  state,
}: HistoryFilterButtonContentPart2Props) => {
  const { draft, genres, handleReset, setDraft, toggleGenre } = state;
  return (
    <BottomSheetScrollView
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingBottom: 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-center justify-between mb-6 mt-2">
        <Text variant="title" className="text-foreground">
          Filter history
        </Text>
        <TouchableOpacity onPress={handleReset} hitSlop={8}>
          <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
            Reset
          </Text>
        </TouchableOpacity>
      </View>

      <Section label="Type">
        <View className="flex-row flex-wrap gap-2">
          {MEDIA_TYPES.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.mediaType === option.value}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  mediaType: option.value,
                }))
              }
            />
          ))}
        </View>
      </Section>

      <Section label="Status">
        <View className="flex-row flex-wrap gap-2">
          {STATUSES.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.status === option.value}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  status: option.value,
                }))
              }
            />
          ))}
        </View>
      </Section>

      <Section label="Sort by">
        <View className="flex-row flex-wrap gap-2">
          {SORTS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={draft.sort === option.value}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  sort: option.value,
                }))
              }
            />
          ))}
        </View>
      </Section>

      {genres.length > 0 && (
        <Section label="Genre">
          <View className="flex-row flex-wrap gap-2">
            {genres.map((genre) => (
              <Chip
                key={genre}
                label={genre}
                selected={draft.genres.includes(genre)}
                onPress={() => toggleGenre(genre)}
              />
            ))}
          </View>
        </Section>
      )}
    </BottomSheetScrollView>
  );
};
