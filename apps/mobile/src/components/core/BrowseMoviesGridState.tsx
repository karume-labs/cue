import type { ReactElement, ReactNode } from "react";
import { useCallback, useMemo, useRef } from "react";
import { type FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MovieCard } from "@/components/core/MovieCard";
import { CreditMovieCard } from "@/features/credits/components/CreditMovieCard";
import { type GridItem, sprinkleProjects } from "@/features/credits/sprinkle";
import type { CreditItem } from "@/features/credits/types";
import { useSettings } from "@/features/settings/contexts/SettingsProvider";
import {
  isMediaDownloaded,
  selectCompletedDownloadsSignature,
} from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { tabContentBottom } from "@/lib/constants";
import { useResponsive } from "@/lib/responsive";
import { useTabBarScroll } from "@/lib/tab-bar-scroll";
import type { Movie } from "@/types/movie";

export interface BrowseMoviesGridProps {
  Header?: ReactNode;
  Footer?: ReactNode;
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
  /** Project cards mixed into the movie grid at a few slots. */
  sprinkles?: CreditItem[];
}

interface GridItemProps {
  item: GridItem;
}

const NO_SPRINKLES: CreditItem[] = [];

export const BrowseMoviesGridState = ({
  Header,
  Footer,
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
  sprinkles = NO_SPRINKLES,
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

  const gridItems = useMemo(
    () => sprinkleProjects(filteredMovies, isOfflineMode ? [] : sprinkles),
    [filteredMovies, isOfflineMode, sprinkles],
  );

  const safeAreaInsets = useSafeAreaInsets();
  const tabScroll = useTabBarScroll();
  // A wide screen fits more posters in a row: 2 on a phone, 3 on a tablet or a
  // phone on its side, 4 on a large tablet. The cell takes its width from the
  // column count, so the cards keep the same shape on every screen.
  const { width, height, columns, sideRail } = useResponsive();
  const cellStyle = useMemo(
    () => ({ width: `${100 / columns}%` }) as const,
    [columns],
  );
  const keyExtractor = useCallback((item: GridItem) => item.key, []);
  const renderItem = useCallback(
    ({ item }: GridItemProps) => (
      <View style={cellStyle} className="p-2">
        {item.kind === "credit" ? (
          <CreditMovieCard item={item.item} />
        ) : (
          <MovieCard isCue={cueIds?.has(item.movie.id)} movie={item.movie} />
        )}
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
  // The grid sits inside the side safe areas; each cell adds p-2 (16 dp)
  // around a poster that is 1.5 times its width tall.
  const contentWidth = width - safeAreaInsets.left - safeAreaInsets.right;
  const cellWidth = contentWidth / columns;
  const cellHeight = Math.round((cellWidth - 16) * 1.5);
  // A rotate or a resize changes the column count, and the list needs a new
  // key for the new cells. Keep the reader's place: remember the offset and
  // scroll back to it when the new grid has its rows.
  const listRef = useRef<FlatList<GridItem>>(null);
  const offsetRef = useRef(0);
  const restoreOffsetRef = useRef<number | null>(null);
  const lastColumnsRef = useRef(columns);
  if (lastColumnsRef.current !== columns) {
    restoreOffsetRef.current = offsetRef.current;
    lastColumnsRef.current = columns;
  }
  // A little air below the last row. The grid ends above the bottom bar, so
  // the last row clears it. With the side rail the system inset stays clear.
  const bottomSpace = tabContentBottom(safeAreaInsets.bottom, sideRail);

  // A pull-to-refresh brings the skeletons back while the data is fetched
  // again, so the wait is visible instead of a list that looks finished. The
  // pull control stays on the skeleton view, so the spinner keeps running.
  return {
    Header,
    Footer,
    bottomSpace,
    cellHeight,
    cellStyle,
    columns,
    emptyComponent,
    errorMessage,
    fallbackHeight,
    gridItems,
    isError,
    isFetchingNextPage,
    isLoading,
    keyExtractor,
    listRef,
    offsetRef,
    onLoadMore,
    onRefresh,
    onRetry,
    refreshing,
    renderItem,
    restoreOffsetRef,
    tabScroll,
  };
};

export const useBrowseMoviesGridState = BrowseMoviesGridState;
