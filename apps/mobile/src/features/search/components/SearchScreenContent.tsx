import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/ui/BackButton";
import { Text } from "@/components/ui/Text";
import { SearchFilterButton } from "@/features/search/components/SearchFilterButton";
import { SearchScreenContentPart2 } from "@/features/search/components/SearchScreenContentPart2";
import type { useSearchScreenState } from "@/features/search/components/use-search-screen-state";
import { SearchField } from "@/features/search/SearchField";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface SearchScreenContentProps {
  state: ReturnType<typeof useSearchScreenState>;
}

export const SearchScreenContent = ({ state }: SearchScreenContentProps) => {
  const { filters, query, setFilters, setQuery, submit } = state;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-background"
    >
      <View
        className="w-full self-center"
        style={{ maxWidth: MAX_CONTENT_WIDTH }}
      >
        <View className="flex-row items-center gap-3 px-4 py-3">
          <BackButton />
          <Text variant="title" className="text-foreground">
            Search
          </Text>
        </View>
        <View className="flex-row items-center gap-3 px-4">
          <SearchField
            value={query}
            onChangeText={setQuery}
            onSubmit={submit}
            autoFocus
          />
          <SearchFilterButton filters={filters} onChange={setFilters} />
        </View>
      </View>

      <SearchScreenContentPart2 state={state} />
    </SafeAreaView>
  );
};
