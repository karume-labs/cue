import { useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MovieCard, SkeletonCard } from "@/components/core/MovieCard";
import { Text } from "@/components/ui/Text";
import { CreditLine } from "@/features/credits/components/CreditLine";
import { useCredit } from "@/features/credits/gate";
import { useCuesRow } from "@/features/cues/use-cues";
import { useLibraryScreenStatePart } from "@/features/shared/components/use-library-screen-state-part";
import { useResponsive } from "@/lib/responsive";

// J2: an empty Library explains itself and offers Cues, instead of a bare
// "No titles found" line.
export const LibraryEmpty = () => {
  const { movies, isLoading } = useCuesRow(4);
  // The handpicked cards follow the same column count as the grid below them.
  const { columns } = useResponsive();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cellStyle = { width: `${100 / columns}%` } as const;
  // The empty grid sits in a -mx-2 row under px-4, so the row is 16 dp wider
  // than the padded content. Each cell adds p-2 around a 2:3 poster.
  const rowWidth = width - insets.left - insets.right - 16;
  const cellHeight = Math.round((rowWidth / columns - 16) * 1.5);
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

export const LibraryScreenState = () => {
  const useLibraryScreenStatePartResult = useLibraryScreenStatePart();
  const { insets, sideRail, activeDownloads } = useLibraryScreenStatePartResult;
  const { segment, downloadsMounted, showActiveRequest } =
    useLibraryScreenStatePartResult;
  const { openSettingsRequest, setOpenSettingsRequest, refreshing } =
    useLibraryScreenStatePartResult;
  const { setFilters, handleRefresh, movies } = useLibraryScreenStatePartResult;
  const { toggleSegment, openActiveDownloads } =
    useLibraryScreenStatePartResult;
  const activeDownloadsLabel =
    activeDownloads > 99
      ? "More than 99 active downloads. Show active downloads"
      : `${activeDownloads} active ${
          activeDownloads === 1 ? "download" : "downloads"
        }. Show active downloads`;
  return {
    activeDownloads,
    activeDownloadsLabel,
    downloadsMounted,
    handleRefresh,
    insets,
    movies,
    openActiveDownloads,
    openSettingsRequest,
    refreshing,
    segment,
    setFilters,
    setOpenSettingsRequest,
    showActiveRequest,
    sideRail,
    toggleSegment,
  };
};

export const useLibraryScreenState = LibraryScreenState;
