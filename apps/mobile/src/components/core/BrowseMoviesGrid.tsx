import { AlertCircle } from "lucide-react-native";
import { type ReactElement, type ReactNode, useCallback, useMemo } from "react";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MovieCard, { SkeletonCard } from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useSettings } from "@/features/settings/contexts/SettingsContext";
import {
  isMediaDownloaded,
  selectCompletedDownloadsSignature,
} from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { PRIMARY } from "@/lib/colors";
import { tabBarSpace } from "@/lib/constants";
import { columnsFor } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import type { Movie } from "@/types/movie";

interface BrowseMoviesGridProps {
  Header?: ReactNode;
  movies?: Movie[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onLoadMore?: () => void;
  isFetchingNextPage?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Ids of the titles that are Cues, to draw the label. */
  cueIds?: Set<string>;
  /** Shown instead of the default "No titles found" line. */
  emptyComponent?: ReactElement;
}

const BrowseMoviesGrid = ({
  Header,
  movies = [],
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onLoadMore,
  isFetchingNextPage,
  refreshing,
  onRefresh,
  cueIds,
  emptyComponent,
}: BrowseMoviesGridProps) => {
  const { isOfflineMode } = useSettings();
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);

  const filteredMovies = useMemo(() => {
    void completedSignature;
    if (!isOfflineMode) return movies;
    const downloads = useAppStore.getState().downloads;
    return movies.filter((movie) => isMediaDownloaded(downloads, movie.id));
    // completedSignature changes only when a download completes or is removed.
  }, [movies, isOfflineMode, completedSignature]);

  const safeAreaInsets = useSafeAreaInsets();
  const tabScroll = useTabBarScroll();
  const { width, height } = useWindowDimensions();
  // A wide screen fits more posters in a row: 2 on a phone, 3 on a tablet or a
  // phone on its side, 4 on a large tablet. The cell takes its width from the
  // column count, so the cards keep the same shape on every screen.
  const columns = columnsFor(width);
  const cellStyle = useMemo(
    () => ({ width: `${100 / columns}%` }) as const,
    [columns],
  );
  const keyExtractor = useCallback((item: Movie) => item.id.toString(), []);
  const renderItem = useCallback(
    ({ item }: { item: Movie }) => (
      <View style={cellStyle} className="p-2">
        <MovieCard isCue={cueIds?.has(item.id)} movie={item} />
      </View>
    ),
    [cellStyle, cueIds],
  );
  // The loading and error branches are measured on the first frame, when the
  // screen above them is still small (132 px, then 1192 px on the phone). The
  // box kept that first zero height and never got another layout, so the
  // skeletons and the error text drew in a 0 px box. They take a real height
  // from the window instead of from the parent.
  const fallbackHeight = Math.max(320, Math.round(height * 0.55));
  // Skeleton cards get an explicit 2:3 height. With `aspect-2/3` alone the
  // cards collapsed and every row stacked at the top of the screen.
  const cellWidth = width / columns;
  const cellHeight = Math.round((cellWidth - 16) * 1.5);
  // Room for the floating tab bar plus a little air below the last row. It sits
  // in the footer, not only in the content padding, so the list always counts
  // it in its scroll range and the last row can clear the bar.
  const bottomSpace = tabBarSpace(safeAreaInsets.bottom) + 24;

  if (isLoading) {
    return (
      <View style={{ flex: 1, minHeight: fallbackHeight }}>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: tabBarSpace(safeAreaInsets.bottom),
          }}
        >
          {Header}
          <Text variant="title" className="text-foreground my-4 px-4">
            Explore
          </Text>
          <View className="flex-row flex-wrap">
            {Array.from({ length: columns * 3 }, (_, i) => i.toString()).map(
              (id) => (
                <View key={`sk-${id}`} style={cellStyle} className="p-2">
                  <SkeletonCard height={cellHeight} />
                </View>
              ),
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={{ flex: 1, minHeight: fallbackHeight }}>
        {Header}
        <View
          className="items-center justify-center gap-4 px-8"
          style={{ flex: 1, minHeight: fallbackHeight }}
        >
          <Icon as={AlertCircle} size={40} className="text-destructive" />
          <Text className="text-foreground font-bold text-[22px] leading-[28px] text-center">
            Could not load titles
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            {errorMessage ?? "Check your connection and try again."}
          </Text>
          {onRetry && (
            <TouchableOpacity
              onPress={onRetry}
              className="bg-primary rounded-md px-6 py-3 mt-2"
            >
              <Text className="text-primary-foreground font-bold">Retry</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <FlatList
      {...tabScroll}
      // A new column count needs a new list: the old one keeps its cell layout.
      key={`grid-${columns}`}
      data={filteredMovies}
      keyExtractor={keyExtractor}
      numColumns={columns}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.5}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing ?? false}
            onRefresh={onRefresh}
            colors={[PRIMARY]}
            tintColor={PRIMARY}
          />
        ) : undefined
      }
      ListHeaderComponent={
        <View>
          {Header}
          <Text variant="title" className="text-foreground my-4 px-4">
            Explore
          </Text>
        </View>
      }
      ListFooterComponent={
        <View>
          {isFetchingNextPage ? (
            <View className="flex-row flex-wrap my-2">
              {Array.from({ length: columns }, (_, i) => i.toString()).map(
                (id) => (
                  <View key={`skf-${id}`} style={cellStyle} className="p-2">
                    <SkeletonCard height={cellHeight} />
                  </View>
                ),
              )}
            </View>
          ) : null}
          <View style={{ height: bottomSpace }} />
        </View>
      }
      ListEmptyComponent={
        emptyComponent ?? (
          <View className="items-center justify-center pt-16 gap-3">
            <Text variant="body" className="text-muted-foreground">
              No titles found
            </Text>
          </View>
        )
      }
    />
  );
};

export default BrowseMoviesGrid;
