import { FlatList, View } from "react-native";
import type { useBrowseMoviesGridState } from "@/components/core/BrowseMoviesGridState";
import { SkeletonCard } from "@/components/core/MovieCard";
import { RefreshControl } from "@/components/ui/RefreshControl";
import { Text } from "@/components/ui/Text";

interface BrowseMoviesGridContentProps {
  state: ReturnType<typeof useBrowseMoviesGridState>;
}

export const BrowseMoviesGridContent = ({
  state,
}: BrowseMoviesGridContentProps) => {
  const {
    Header,
    Footer,
    bottomSpace,
    cellHeight,
    cellStyle,
    columns,
    emptyComponent,
    filteredMovies,
    isFetchingNextPage,
    keyExtractor,
    listRef,
    offsetRef,
    onLoadMore,
    onRefresh,
    refreshing,
    renderItem,
    restoreOffsetRef,
    tabScroll,
  } = state;
  return (
    <FlatList
      {...tabScroll}
      ref={listRef}
      onScroll={(event) => {
        offsetRef.current = event.nativeEvent.contentOffset.y;
        tabScroll.onScroll(event);
      }}
      onContentSizeChange={() => {
        const offset = restoreOffsetRef.current;
        if (offset == null) return;
        restoreOffsetRef.current = null;
        requestAnimationFrame(() => {
          listRef.current?.scrollToOffset({ offset, animated: false });
        });
      }}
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
            // The grid sits under the screen header inside the safe area.
            belowSafeArea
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
          {Footer}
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
