import { useLocalSearchParams } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useMemo } from "react";
import { FlatList, StatusBar, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MovieCard, SkeletonCard } from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import {
  useMoreLikeThisQuery,
  useMovieDetailsQuery,
} from "@/features/discover/services/queries";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { router } from "@/lib/navigation";
import { useResponsive } from "@/lib/responsive";
import type { MediaType, Movie } from "@/types/movie";

const GAP = 12;
const PADDING = 16;

// All titles similar to one film or show, one scrollable page: the full list
// behind the "See more" card on the media detail screen.
const MoreLikeThisScreen = () => {
  const { type, id } = useLocalSearchParams<{ type: string; id: string }>();
  const mediaType: MediaType =
    (Array.isArray(type) ? type[0] : type) === "tv" ? "tv" : "movie";
  const tmdbId = Number(Array.isArray(id) ? id[0] : id);
  const { width } = useWindowDimensions();
  const { columns } = useResponsive();
  const { data: movie } = useMovieDetailsQuery(mediaType, tmdbId);
  const genres = useMemo(() => movie?.genres ?? [], [movie?.genres]);
  const query = useMoreLikeThisQuery(mediaType, tmdbId, genres);
  const bookmarks = useAppStore((state) => state.bookmarks);
  const cueIds = useMemo(
    () => new Set(bookmarks.map((item) => item.id)),
    [bookmarks],
  );

  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const cardWidth = Math.floor(
    (width - PADDING * 2 - GAP * (columns - 1)) / columns,
  );
  const cardHeight = Math.round(cardWidth * 1.5);
  const skeletonIds = Array.from(
    { length: columns * 3 },
    (_, index) => `similar-skeleton-${index}`,
  );

  const loadMore = () => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage();
    }
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar translucent backgroundColor="transparent" />
      <SafeAreaView edges={["top", "left", "right"]}>
        <View className="flex-row items-center gap-3 px-4 py-3">
          <HelpTouchable
            help={HELP.back}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="size-10 bg-muted/60 items-center justify-center rounded-md border border-border/10"
          >
            <Icon as={ChevronLeft} size={20} className="text-foreground" />
          </HelpTouchable>
          <Text variant="title" className="text-foreground flex-1">
            More Like This
          </Text>
        </View>
      </SafeAreaView>

      <FlatList
        data={items as Movie[]}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        key={`similar-grid-${columns}`}
        columnWrapperStyle={{ gap: GAP, paddingHorizontal: PADDING }}
        contentContainerStyle={{
          gap: GAP,
          paddingTop: 8,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          query.isLoading ? (
            <View
              className="flex-row flex-wrap"
              style={{ gap: GAP, paddingHorizontal: PADDING }}
            >
              {skeletonIds.map((id) => (
                <View key={id} style={{ width: cardWidth }}>
                  <SkeletonCard height={cardHeight} />
                </View>
              ))}
            </View>
          ) : (
            <View className="items-center px-8 py-16">
              <Text className="text-[15px] leading-[22px] text-muted-foreground text-center">
                No similar titles found for this one.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View
              className="flex-row"
              style={{ gap: GAP, paddingHorizontal: PADDING }}
            >
              {skeletonIds.slice(0, columns).map((id) => (
                <View key={`footer-${id}`} style={{ width: cardWidth }}>
                  <SkeletonCard height={cardHeight} />
                </View>
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={{ width: cardWidth }}>
            <MovieCard movie={item} isCue={cueIds.has(item.id)} />
          </View>
        )}
      />
    </View>
  );
};

export default MoreLikeThisScreen;
