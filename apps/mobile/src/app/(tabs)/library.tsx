import { router, useLocalSearchParams } from "expo-router";
import {
  Download as DownloadIcon,
  Library as LibraryIcon,
  Search as SearchIcon,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import DownloadsScreen from "@/app/(tabs)/downloads";
import BrowseMoviesGrid from "@/components/core/BrowseMoviesGrid";
import FilterBottomSheetButton from "@/components/core/FilterBottomSheetButton";
import FloatingSwitch from "@/components/core/FloatingSwitch";
import MovieCard from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { CuesSection } from "@/features/cues/components/CuesSection";
import { useCuesRow } from "@/features/cues/useCues";
import ContinueWatchingCarousel from "@/features/discover/components/ContinueWatchingCarousel";
import { ExploreRecommendations } from "@/features/discover/components/ExploreRecommendations";
import ScreenTip from "@/features/onboarding/components/ScreenTip";
import { PlaylistCarousel } from "@/features/playlists/components/PlaylistCarousel";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { FLOATING_BUTTON_STACK_OFFSET, tabBarSpace } from "@/lib/constants";
import {
  applyFilters,
  DEFAULT_FILTERS,
  type FilterState,
} from "@/lib/filtering";
import { useResponsive } from "@/lib/responsive";
import { DownloadService } from "@/services/downloads/DownloadManager";

// J2: an empty Library explains itself and offers Cues, instead of a bare
// "No titles found" line.
const LibraryEmpty = () => {
  const { movies } = useCuesRow(4);
  // The handpicked cards follow the same column count as the grid below them.
  const { columns } = useResponsive();
  const cellStyle = { width: `${100 / columns}%` } as const;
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
          <View key={movie.id} style={cellStyle} className="p-2">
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
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView
        edges={["top"]}
        className="flex-1 bg-background"
        style={{ flex: 1 }}
      >
        <View className="flex-row items-center gap-3 pt-6 px-4">
          <TouchableOpacity
            onPress={() => router.push("/search")}
            className="flex-1 flex-row items-center gap-3 bg-muted/50 border border-border/60 rounded-xs px-4 h-12"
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

        <View className="pt-3" />

        {segment === "downloads" ? (
          <DownloadsScreen bottomOffset={FLOATING_BUTTON_STACK_OFFSET} />
        ) : (
          <BrowseMoviesGrid
            movies={movies}
            emptyComponent={<LibraryEmpty />}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            Header={
              <>
                <ContinueWatchingCarousel />
                <CuesSection />
                <PlaylistCarousel />
                <ExploreRecommendations />
              </>
            }
          />
        )}
        <ScreenTip tipId="library" path="/library" />
      </SafeAreaView>

      <FloatingSwitch
        label={segment === "library" ? "Downloads" : "Library"}
        icon={segment === "library" ? DownloadIcon : LibraryIcon}
        badge={segment === "library" && activeDownloads > 0}
        accessibilityLabel={
          segment === "library" ? "Show your downloads" : "Show your library"
        }
        onPress={() =>
          setSegment((current) =>
            current === "library" ? "downloads" : "library",
          )
        }
        bottom={tabBarSpace(insets.bottom)}
      />
    </View>
  );
};

export default LibraryScreen;
