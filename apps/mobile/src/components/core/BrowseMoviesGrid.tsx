import { ScrollView, View } from "react-native";
import { BrowseMoviesGridContent } from "@/components/core/BrowseMoviesGridContent";
import { BrowseMoviesGridError } from "@/components/core/BrowseMoviesGridError";
import {
  type BrowseMoviesGridProps,
  useBrowseMoviesGridState,
} from "@/components/core/BrowseMoviesGridState";
import { SkeletonCard } from "@/components/core/MovieCard";
import { RefreshControl } from "@/components/ui/RefreshControl";
import { Text } from "@/components/ui/Text";

export const BrowseMoviesGrid = (props: BrowseMoviesGridProps) => {
  const state = useBrowseMoviesGridState(props);
  const {
    Header,
    bottomSpace,
    cellHeight,
    cellStyle,
    columns,
    errorMessage,
    fallbackHeight,
    isError,
    isLoading,
    onRefresh,
    onRetry,
    refreshing,
  } = state;
  if (isLoading || refreshing) {
    return (
      <View style={{ flex: 1, minHeight: fallbackHeight }}>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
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
          <View style={{ height: bottomSpace }} />
        </ScrollView>
      </View>
    );
  }
  if (isError) {
    return (
      <BrowseMoviesGridError
        Header={Header}
        errorMessage={errorMessage}
        fallbackHeight={fallbackHeight}
        onRetry={onRetry}
      />
    );
  }
  return <BrowseMoviesGridContent state={state} />;
};
