import { View } from "react-native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { SearchFilterChip } from "@/features/search/components/SearchFilterChip";
import { SearchFilterSection } from "@/features/search/components/SearchFilterSection";
import type { useSearchFilterButtonState } from "@/features/search/components/use-search-filter-button-state";
import {
  SEARCH_GENRES,
  SEARCH_LANGUAGES,
  SEARCH_RATING_OPTIONS,
} from "@/features/search/search-filters";

interface SearchFilterButtonContentPart3Props {
  state: ReturnType<typeof useSearchFilterButtonState>;
}

export const SearchFilterButtonContentPart3 = ({
  state,
}: SearchFilterButtonContentPart3Props) => {
  const {
    draft,
    setDraft,
    setYearText,
    toggleGenre,
    yearFromText,
    yearToText,
  } = state;
  return (
    <>
      <SearchFilterSection label="Year">
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text className="text-foreground/70 text-[13px] leading-[18px] mb-1.5">
              From
            </Text>
            <Input
              value={yearFromText}
              onChangeText={(text) => setYearText("yearFrom", text)}
              placeholder="Any"
              keyboardType="number-pad"
              maxLength={4}
              className="h-12"
            />
          </View>
          <View className="flex-1">
            <Text className="text-foreground/70 text-[13px] leading-[18px] mb-1.5">
              To
            </Text>
            <Input
              value={yearToText}
              onChangeText={(text) => setYearText("yearTo", text)}
              placeholder="Any"
              keyboardType="number-pad"
              maxLength={4}
              className="h-12"
            />
          </View>
        </View>
      </SearchFilterSection>

      <SearchFilterSection label="Minimum rating">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_RATING_OPTIONS.map((option) => (
            <SearchFilterChip
              key={option.value}
              label={option.label}
              selected={draft.minRating === option.value}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  minRating: option.value,
                }))
              }
            />
          ))}
        </View>
      </SearchFilterSection>

      <SearchFilterSection label="Language">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_LANGUAGES.map((option) => (
            <SearchFilterChip
              key={option.value || "any"}
              label={option.label}
              selected={draft.language === option.value}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  language: option.value,
                }))
              }
            />
          ))}
        </View>
      </SearchFilterSection>

      <SearchFilterSection label="Genre">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_GENRES.map((genre) => (
            <SearchFilterChip
              key={genre}
              label={genre}
              selected={draft.genres.includes(genre)}
              onPress={() => toggleGenre(genre)}
            />
          ))}
        </View>
      </SearchFilterSection>
    </>
  );
};
