import { View } from "react-native";
import { SearchFilterChip } from "@/features/search/components/SearchFilterChip";
import { SearchFilterSection } from "@/features/search/components/SearchFilterSection";
import type { useSearchFilterButtonState } from "@/features/search/components/use-search-filter-button-state";
import {
  SEARCH_SCOPE_OPTIONS,
  SEARCH_SORT_OPTIONS,
  SEARCH_TYPE_OPTIONS,
} from "@/features/search/search-filters";

interface SearchFilterButtonContentPart2Props {
  state: ReturnType<typeof useSearchFilterButtonState>;
}

export const SearchFilterButtonContentPart2 = ({
  state,
}: SearchFilterButtonContentPart2Props) => {
  const { draft, setDraft } = state;
  return (
    <>
      <SearchFilterSection label="Search in">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_SCOPE_OPTIONS.map((option) => (
            <SearchFilterChip
              key={option.value}
              label={option.label}
              selected={draft.scope === option.value}
              onPress={() =>
                setDraft((previous) => ({ ...previous, scope: option.value }))
              }
            />
          ))}
        </View>
      </SearchFilterSection>

      <SearchFilterSection label="Type">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_TYPE_OPTIONS.map((option) => (
            <SearchFilterChip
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
      </SearchFilterSection>

      <SearchFilterSection label="Sort by">
        <View className="flex-row flex-wrap gap-2">
          {SEARCH_SORT_OPTIONS.map((option) => (
            <SearchFilterChip
              key={option.value}
              label={option.label}
              selected={draft.sort === option.value}
              onPress={() =>
                setDraft((previous) => ({ ...previous, sort: option.value }))
              }
            />
          ))}
        </View>
      </SearchFilterSection>
    </>
  );
};
