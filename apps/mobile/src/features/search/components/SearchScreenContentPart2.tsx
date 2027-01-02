import {
  History as HistoryIcon,
  Search as SearchIcon,
  X,
} from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { BrowseMoviesGrid } from "@/components/core/BrowseMoviesGrid";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useSearchScreenState } from "@/features/search/components/use-search-screen-state";
import { tabContentBottom } from "@/lib/constants";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface SearchScreenContentPart2Props {
  state: ReturnType<typeof useSearchScreenState>;
}

export const SearchScreenContentPart2 = ({
  state,
}: SearchScreenContentPart2Props) => {
  const {
    clearSearchHistory,
    error,
    fetchNextPage,
    hasNextPage,
    history,
    insets,
    isError,
    isFetchingNextPage,
    isLoading,
    isPending,
    isRefetching,
    refetch,
    results,
    runHistoryItem,
    searching,
    sideRail,
  } = state;
  return (
    <>
      {searching ? (
        <BrowseMoviesGrid
          movies={results}
          isLoading={isLoading || isPending}
          isError={isError && results.length === 0}
          errorMessage={(error as Error)?.message}
          onRetry={refetch}
          onLoadMore={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          isFetchingNextPage={isFetchingNextPage}
          refreshing={isRefetching}
          onRefresh={refetch}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            width: "100%",
            maxWidth: MAX_CONTENT_WIDTH,
            alignSelf: "center",
            paddingHorizontal: 16,
            paddingTop: 20,
          }}
        >
          {history.length > 0 ? (
            <>
              <View className="flex-row items-center justify-between mb-2 px-1">
                <Text className="text-[15px] leading-[22px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Recent searches
                </Text>
                <TouchableOpacity
                  onPress={clearSearchHistory}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search history"
                  className="flex-row items-center gap-1 px-2 py-1"
                >
                  <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground">
                    Clear
                  </Text>
                  <Icon as={X} size={14} className="text-muted-foreground" />
                </TouchableOpacity>
              </View>
              <View className="bg-card border border-border/50 rounded-md overflow-hidden">
                {history.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => runHistoryItem(item)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Search for ${item}`}
                    className="flex-row items-center gap-3 px-4 py-3 border-b border-border/10"
                  >
                    <Text
                      numberOfLines={1}
                      className="flex-1 text-[15px] leading-[22px] text-foreground"
                    >
                      {item}
                    </Text>
                    <Icon
                      as={HistoryIcon}
                      size={18}
                      className="text-muted-foreground"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <View className="items-center px-6 pt-16 gap-3">
              <View className="size-14 items-center justify-center rounded-md bg-primary/10">
                <Icon as={SearchIcon} size={24} className="text-primary" />
              </View>
              <Text className="text-[17px] leading-[24px] font-semibold text-foreground text-center">
                Find something to watch
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground text-center">
                Search movies, shows and anime. Your recent searches show here.
              </Text>
            </View>
          )}
          <View style={{ height: tabContentBottom(insets.bottom, sideRail) }} />
        </ScrollView>
      )}
    </>
  );
};
