import { Clock, X } from "lucide-react-native";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaRow from "@/components/core/MediaRow";
import MovieCard from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import AdvancedSearchOffer from "@/features/advanced-search/components/AdvancedSearchOffer";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { useCuesRow } from "@/features/cues/useCues";
import SearchField from "@/features/search/SearchField";
import { useSearchEngine } from "@/features/search/useSearchEngine";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { useResponsive } from "@/lib/responsive";
import { useThemeColors } from "@/lib/useThemeColors";

const SearchScreen = () => {
  // The result wall keeps the same card shape on a phone, a tablet or a
  // phone on its side, so a wide screen shows more columns rather than
  // two giant posters.
  const { columns } = useResponsive();
  const cellStyle = { width: `${100 / columns}%` } as const;
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // One engine for every search bar: text, debounce, request, Cue picks, rank.
  const search = useSearchEngine();
  const { debounced, query, setQuery } = search;

  const recentSearches = useAppStore((state) => state.recentSearches);
  const addRecentSearch = useAppStore((state) => state.addRecentSearch);
  const removeRecentSearch = useAppStore((state) => state.removeRecentSearch);
  const clearRecentSearches = useAppStore((state) => state.clearRecentSearches);
  // Search with no query and nothing typed is a rest moment.
  const idleCredit = useCredit("search_idle", debounced.length === 0);
  const picksRow = useCuesRow(10);

  const selectRecent = (recent: string) => {
    setQuery(recent);
    addRecentSearch(recent);
  };

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pt-4 pb-3 shrink-0">
        <SearchField
          value={query}
          onChangeText={setQuery}
          onSubmit={search.submit}
          autoFocus
        />
      </View>

      {!debounced ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {recentSearches.length > 0 && (
            <>
              <View className="flex-row items-center justify-between mb-3">
                <Text variant="headline" className="text-foreground">
                  Recent searches
                </Text>
                <TouchableOpacity onPress={clearRecentSearches} hitSlop={8}>
                  <Text className="text-primary text-[13px] leading-[18px]">
                    Clear
                  </Text>
                </TouchableOpacity>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {recentSearches.map((recent) => (
                  <TouchableOpacity
                    key={recent}
                    onPress={() => selectRecent(recent)}
                    className="min-h-9 flex-row items-center gap-1.5 bg-card border border-border/60 rounded-xs pl-3 pr-2"
                  >
                    <Icon
                      as={Clock}
                      size={13}
                      className="text-muted-foreground"
                    />
                    <Text className="text-foreground text-[15px] leading-[22px]">
                      {recent}
                    </Text>
                    <TouchableOpacity
                      onPress={() => removeRecentSearch(recent)}
                      hitSlop={8}
                      accessibilityLabel={`Remove ${recent}`}
                    >
                      <Icon
                        as={X}
                        size={13}
                        className="text-muted-foreground/60"
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          {!search.cuesOff && picksRow.movies.length > 0 && (
            // The padding above is the gap when this is the first block; the
            // extra margin only separates it from Recent searches.
            <View
              className={recentSearches.length > 0 ? "mt-6 -mx-4" : "-mx-4"}
            >
              <MediaRow
                title="Cues"
                movies={picksRow.movies}
                cueIds={picksRow.cues}
              />
            </View>
          )}
          <Text className="text-muted-foreground text-[15px] leading-[22px] mt-6 text-center">
            {recentSearches.length === 0
              ? "Search for a movie, show, or anime to start exploring."
              : "Type to search across movies and shows."}
          </Text>
          {idleCredit.item && (
            <View className="mt-6">
              <CreditLine
                item={idleCredit.item}
                onDismiss={idleCredit.dismiss}
                className="py-1"
              />
            </View>
          )}
        </ScrollView>
      ) : search.isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={search.results}
          keyExtractor={(item) => item.id.toString()}
          numColumns={columns}
          key={`search-grid-${columns}`}
          renderItem={({ item }) => (
            <View style={cellStyle} className="p-2">
              <MovieCard movie={item} isCue={search.cueIds.has(item.id)} />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          ListHeaderComponent={
            search.localHits.length > 0 ? (
              <View className="mt-2 mb-2">
                <Text variant="headline" className="text-foreground mb-2">
                  In your library
                </Text>
                <View className="flex-row flex-wrap -mx-2">
                  {search.localHits.map((hit) => (
                    <View key={hit.id} style={cellStyle} className="p-2">
                      <MovieCard movie={hit.movie} />
                    </View>
                  ))}
                </View>
              </View>
            ) : null
          }
          ListEmptyComponent={
            // The on-device hits render above this block, so a missed network
            // answer must not claim that there is nothing at all.
            <View className="pt-16 gap-2 px-8">
              {search.localHits.length === 0 && (
                <>
                  <Text variant="title" className="text-foreground text-center">
                    No results for "{debounced}"
                  </Text>
                  <Text
                    variant="body"
                    className="text-muted-foreground text-center"
                  >
                    Try a different spelling or a more general title.
                  </Text>
                </>
              )}
              {search.fallbackCues.length > 0 && (
                <>
                  <Text variant="headline" className="text-foreground mt-8">
                    You might like these instead
                  </Text>
                  <View className="flex-row flex-wrap -mx-2">
                    {search.fallbackCues.map((candidate) => (
                      <View
                        key={candidate.movie.id}
                        style={cellStyle}
                        className="p-2"
                      >
                        <MovieCard movie={candidate.movie} isCue />
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>
          }
        />
      )}

      {/* One showing, on an empty search, for people who finished onboarding
          before Advanced search existed. */}
      {!debounced && <AdvancedSearchOffer />}
    </View>
  );
};

export default SearchScreen;
