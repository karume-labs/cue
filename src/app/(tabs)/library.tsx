import { router, useLocalSearchParams } from "expo-router";
import { Search as SearchIcon } from "lucide-react-native";
import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DownloadsScreen from "@/app/(tabs)/downloads";
import BrowseMoviesGrid from "@/components/core/BrowseMoviesGrid";
import FilterBottomSheetButton from "@/components/core/FilterBottomSheetButton";
import MediaRow from "@/components/core/MediaRow";
import MovieCard from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { useCuesRow } from "@/features/cues/useCues";
import ContinueWatchingCarousel from "@/features/discover/components/ContinueWatchingCarousel";
import { ExploreRecommendations } from "@/features/discover/components/ExploreRecommendations";
import { PlaylistCarousel } from "@/features/playlists/components/PlaylistCarousel";
import { useAppStore } from "@/features/shared/store/useAppStore";
import {
  applyFilters,
  DEFAULT_FILTERS,
  type FilterState,
} from "@/lib/filtering";
import { DownloadService } from "@/services/downloads/DownloadManager";

// Cues get their own row in Library, above the lists, so the hand-picked
// titles are present even when the user has few bookmarks.
const CuesRail = () => {
  const level = useAppStore((state) => state.settings.cuesLevel ?? "standard");
  const { movies, cues } = useCuesRow(10);
  if (level === "off" || movies.length === 0) return null;
  return (
    <MediaRow
      title="Cues"
      movies={movies}
      cueIds={cues}
      onSeeAll={() => router.push("/cues")}
    />
  );
};

// J2: an empty Library explains itself and offers Cues, instead of a bare
// "No titles found" line.
const LibraryEmpty = () => {
  const { movies } = useCuesRow(4);
  // An empty Library is a rest moment: the user is not in the middle of a task.
  const credit = useCredit("library_empty");
  return (
    <View className="px-4 pt-2 pb-24">
      <Text variant="headline" className="text-foreground">
        Your library is empty
      </Text>
      <Text variant="caption" className="mt-1">
        Bookmark a title to keep it here. These hand-picked titles are a start.
      </Text>
      <View className="flex-row flex-wrap -mx-2 mt-2">
        {movies.map((movie) => (
          <View key={movie.id} className="w-1/2 p-2">
            <MovieCard movie={movie} isCue />
          </View>
        ))}
      </View>
      {credit.item && (
        <View className="mt-4">
          <CreditLine
            item={credit.item}
            onDismiss={credit.dismiss}
            className="py-1"
          />
        </View>
      )}
    </View>
  );
};

const LibraryScreen = () => {
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloads = useAppStore((state) => state.downloads);
  const params = useLocalSearchParams<{ tab?: string }>();
  const [segment, setSegment] = useState<"library" | "downloads">(
    params.tab === "downloads" ? "downloads" : "library",
  );
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await DownloadService.reconcileDownloads();
    } finally {
      setRefreshing(false);
    }
  };

  const movies = useMemo(
    () => applyFilters(bookmarks, filters, downloads),
    [bookmarks, filters, downloads],
  );

  const activeDownloads = Object.values(downloads).filter(
    (d) => d.state === "downloading" || d.state === "paused",
  ).length;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 pt-6 px-4">
        <TouchableOpacity
          onPress={() => router.push("/search")}
          className="flex-1 flex-row items-center gap-3 bg-muted/50 border border-border/60 rounded-[8px] px-4 h-12"
          accessibilityRole="button"
          accessibilityLabel="Search"
        >
          <Icon
            as={SearchIcon}
            className="text-muted-foreground/70"
            size={16}
          />
          <Text className="text-muted-foreground text-[15px] leading-[22px]">
            Search movies, shows, anime…
          </Text>
        </TouchableOpacity>
        {segment === "library" && (
          <FilterBottomSheetButton onFilterChange={setFilters} />
        )}
      </View>

      {/* Library | Downloads segments. Downloads left the bottom bar (I2). */}
      <View className="flex-row gap-2 px-4 pt-4 pb-2">
        {(
          [
            ["library", "Library"],
            ["downloads", "Downloads"],
          ] as const
        ).map(([value, label]) => {
          const active = segment === value;
          return (
            <TouchableOpacity
              key={value}
              onPress={() => setSegment(value)}
              accessibilityState={active ? { selected: true } : {}}
              className={`flex-row items-center gap-2 px-4 h-9 rounded-[8px] border ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/50"}`}
            >
              <Text
                className={`text-[15px] leading-[22px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
              </Text>
              {value === "downloads" && activeDownloads > 0 && (
                <View className="size-2 rounded-full bg-primary" />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {segment === "downloads" ? (
        <DownloadsScreen />
      ) : (
        <BrowseMoviesGrid
          movies={movies}
          emptyComponent={<LibraryEmpty />}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          Header={
            <>
              <ContinueWatchingCarousel />
              <CuesRail />
              <PlaylistCarousel />
              <ExploreRecommendations />
            </>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default LibraryScreen;
