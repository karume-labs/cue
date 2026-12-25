import { router, useLocalSearchParams } from "expo-router";
import {
  Download as DownloadIcon,
  Library as LibraryIcon,
  Search as SearchIcon,
} from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { TouchableOpacity, useWindowDimensions, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import DownloadsScreen from "@/app/(tabs)/downloads";
import BrowseMoviesGrid from "@/components/core/BrowseMoviesGrid";
import FilterBottomSheetButton from "@/components/core/FilterBottomSheetButton";
import FloatingCounter from "@/components/core/FloatingCounter";
import MovieCard, { SkeletonCard } from "@/components/core/MovieCard";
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
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { tabBarSpace } from "@/lib/constants";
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
  const { movies, isLoading } = useCuesRow(4);
  // The handpicked cards follow the same column count as the grid below them.
  const { columns } = useResponsive();
  const { width } = useWindowDimensions();
  const cellStyle = { width: `${100 / columns}%` } as const;
  const cellHeight = Math.round((width / columns - 16) * 1.5);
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
        {isLoading && movies.length === 0
          ? Array.from({ length: columns }, (_, i) => i.toString()).map(
              (id) => (
                <View
                  key={`library-sk-${id}`}
                  style={cellStyle}
                  className="p-2"
                >
                  <SkeletonCard height={cellHeight} />
                </View>
              ),
            )
          : movies.map((movie) => (
              <View key={movie.id} style={cellStyle} className="p-2">
                <MovieCard movie={movie} isCue />
              </View>
            ))}
      </View>
      {credit.item && (
        <View className="mt-6 w-full max-w-[520px] self-center">
          <CreditLine item={credit.item} onDismiss={credit.dismiss} />
        </View>
      )}
    </View>
  );
};

const LibraryScreen = () => {
  const insets = useSafeAreaInsets();
  const bookmarks = useAppStore((state) => state.bookmarks);
  // Only the download states matter here; progress and speed change every
  // second while a download runs and must not re-render this screen.
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const activeDownloads = useAppStore((state) => {
    let count = 0;
    for (const key in state.downloads) {
      // Same rule as the Active tab on the Downloads screen: anything that is
      // not complete is still an active download (queued, downloading, paused).
      if (state.downloads[key].state !== "complete") {
        count += 1;
      }
    }
    return count;
  });
  const params = useLocalSearchParams<{
    tab?: string;
    downloadId?: string;
    focus?: string;
  }>();
  const [segment, setSegment] = useState<"library" | "downloads">(
    params.tab === "downloads" ? "downloads" : "library",
  );
  // Downloads mounts on the first visit and then stays mounted (hidden) so
  // every later switch is instant and keeps its scroll and tab state.
  const [downloadsMounted, setDownloadsMounted] = useState(
    params.tab === "downloads",
  );
  const [showActiveRequest, setShowActiveRequest] = useState(0);

  // A download notification lands on this tab with tab=downloads. Show the
  // Downloads view even when the tab was already open on its library side. The
  // key includes the tap nonce, so a second notification opens the view again.
  const downloadsRequestKey =
    params.tab === "downloads"
      ? `${params.downloadId ?? ""}:${params.focus ?? ""}`
      : "";
  useEffect(() => {
    if (!downloadsRequestKey) return;
    setDownloadsMounted(true);
    setSegment("downloads");
  }, [downloadsRequestKey]);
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

  const movies = useMemo(() => {
    void downloadsSignature;
    return applyFilters(bookmarks, filters, useAppStore.getState().downloads);
  }, [bookmarks, filters, downloadsSignature]);

  const toggleSegment = () => {
    if (segment === "library") {
      setDownloadsMounted(true);
      setSegment("downloads");
    } else {
      setSegment("library");
    }
  };
  const openActiveDownloads = () => {
    setDownloadsMounted(true);
    setSegment("downloads");
    setShowActiveRequest((value) => value + 1);
  };
  const activeDownloadsLabel =
    activeDownloads > 99
      ? "More than 99 active downloads. Show active downloads"
      : `${activeDownloads} active ${
          activeDownloads === 1 ? "download" : "downloads"
        }. Show active downloads`;
  return (
    <View className="flex-1 bg-background">
      <SafeAreaView
        edges={["top"]}
        className="flex-1 bg-background"
        style={{ flex: 1 }}
      >
        <View className="flex-row items-center gap-3 pt-3 px-4">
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
          <TouchableOpacity
            onPress={toggleSegment}
            accessibilityRole="button"
            accessibilityLabel={
              segment === "library"
                ? "Show your downloads"
                : "Show your library"
            }
            className="bg-card size-12 rounded-md border border-border items-center justify-center"
          >
            <Icon
              as={segment === "library" ? DownloadIcon : LibraryIcon}
              className="text-foreground"
              size={18}
            />
          </TouchableOpacity>
          {segment === "library" && (
            <FilterBottomSheetButton onFilterChange={setFilters} />
          )}
        </View>

        <View className="pt-3" />

        <View
          style={{
            flex: 1,
            display: segment === "library" ? "flex" : "none",
          }}
        >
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
        </View>
        {downloadsMounted && (
          <View
            style={{
              flex: 1,
              display: segment === "downloads" ? "flex" : "none",
            }}
          >
            <DownloadsScreen embedded showActiveRequest={showActiveRequest} />
          </View>
        )}
        <ScreenTip tipId="library" path="/library" />
      </SafeAreaView>
      {segment === "library" && (
        <FloatingCounter
          count={activeDownloads}
          bottom={tabBarSpace(insets.bottom)}
          onPress={openActiveDownloads}
          accessibilityLabel={activeDownloadsLabel}
        />
      )}
    </View>
  );
};

export default LibraryScreen;
