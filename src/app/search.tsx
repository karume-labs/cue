import { useQuery } from "@tanstack/react-query";
import { Clock, Search as SearchIcon, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaRow from "@/components/core/MediaRow";
import MovieCard from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { pickKey, searchPickLimit } from "@/features/curated/blend";
import { matchPicks, relatedPicks } from "@/features/curated/search";
import {
  useCuratedCandidates,
  useCuratedPicksRow,
} from "@/features/curated/useCurated";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { PLACEHOLDER } from "@/lib/colors";
import { useThemeColors } from "@/lib/useThemeColors";
import { searchMulti } from "@/services/tmdb/endpoints";

const SearchScreen = () => {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => setDebounced(query.trim()), 400);
    return () => clearTimeout(handler);
  }, [query]);

  const { data, isLoading } = useQuery({
    queryKey: ["search-multi", debounced],
    queryFn: () => searchMulti(debounced, 1),
    enabled: debounced.length > 0,
    staleTime: 60_000,
  });
  const results = data?.items ?? [];

  const {
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    hiddenPicks,
  } = useAppStore();
  const curatedLevel = useAppStore(
    (state) => state.settings.curatedLevel ?? "standard",
  );
  const { candidates } = useCuratedCandidates();
  const picksRow = useCuratedPicksRow(10);

  // J5: a pick that matches by title or alias goes first, then normal results.
  // The level sets how many matches lead (Light 1, Standard 2, Heavy all).
  const visiblePicks = candidates.filter(
    (candidate) => !hiddenPicks.includes(pickKey(candidate.pick)),
  );
  const matchedPicks = debounced
    ? matchPicks(visiblePicks, debounced).slice(
        0,
        searchPickLimit(curatedLevel),
      )
    : [];
  const pickMovies = matchedPicks.map((candidate) => candidate.movie);
  const pickIds = new Set(pickMovies.map((movie) => movie.id));
  const merged = [
    ...pickMovies,
    ...results.filter((item) => !pickIds.has(item.id)),
  ];
  const fallbackPicks = relatedPicks(visiblePicks, results[0]?.genres ?? []);

  const submitSearch = () => {
    if (query.trim()) addRecentSearch(query);
    Keyboard.dismiss();
  };

  const selectRecent = (recent: string) => {
    setQuery(recent);
    setDebounced(recent.trim());
    addRecentSearch(recent);
  };

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pt-4">
        <View className="flex-1 flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-xl px-4 h-12">
          <Icon
            as={SearchIcon}
            className="text-muted-foreground/70"
            size={16}
          />
          <Input
            className="flex-1 text-sm text-foreground border-0 shadow-none h-auto py-0 px-0"
            style={{ backgroundColor: "transparent" }}
            placeholder="Search movies, shows, anime..."
            placeholderTextColor={PLACEHOLDER}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery("")}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <Icon as={X} className="text-muted-foreground/70" size={16} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {!debounced ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {recentSearches.length > 0 && (
            <>
              <View className="flex-row items-center justify-between mb-3">
                <Text variant="headline" className="text-foreground">
                  Recent searches
                </Text>
                <TouchableOpacity onPress={clearRecentSearches} hitSlop={8}>
                  <Text className="text-primary text-xs">Clear</Text>
                </TouchableOpacity>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {recentSearches.map((recent) => (
                  <TouchableOpacity
                    key={recent}
                    onPress={() => selectRecent(recent)}
                    className="flex-row items-center gap-1.5 bg-card border border-border/60 rounded-full pl-3 pr-2 py-2"
                  >
                    <Icon
                      as={Clock}
                      size={13}
                      className="text-muted-foreground"
                    />
                    <Text className="text-foreground text-sm">{recent}</Text>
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
          {picksRow.movies.length > 0 && (
            <View className="mt-6 -mx-4">
              <MediaRow
                title="Cue picks"
                movies={picksRow.movies}
                pickIds={picksRow.picks}
              />
            </View>
          )}
          <Text className="text-muted-foreground text-sm mt-6 text-center">
            {recentSearches.length === 0
              ? "Search for a movie, show, or anime to start exploring."
              : "Type to search across movies and shows."}
          </Text>
        </ScrollView>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={merged}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          renderItem={({ item }) => (
            <View className="w-1/2 p-2">
              <MovieCard movie={item} isPick={pickIds.has(item.id)} />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          ListEmptyComponent={
            <View className="pt-16 gap-2 px-8">
              <Text variant="title" className="text-foreground text-center">
                No results for "{debounced}"
              </Text>
              <Text
                variant="body"
                className="text-muted-foreground text-center"
              >
                Try a different spelling or a more general title.
              </Text>
              {fallbackPicks.length > 0 && (
                <>
                  <Text variant="headline" className="text-foreground mt-8">
                    You might like these instead
                  </Text>
                  <View className="flex-row flex-wrap -mx-2">
                    {fallbackPicks.map((candidate) => (
                      <View key={candidate.movie.id} className="w-1/2 p-2">
                        <MovieCard movie={candidate.movie} isPick />
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>
          }
        />
      )}
    </View>
  );
};

export default SearchScreen;
