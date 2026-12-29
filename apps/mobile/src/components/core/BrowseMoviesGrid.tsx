import { AlertCircle } from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { BrowseMoviesGridContent } from "@/components/core/BrowseMoviesGridContent";
import {
  type BrowseMoviesGridProps,
  useBrowseMoviesGridState,
} from "@/components/core/BrowseMoviesGridState";
import { SkeletonCard } from "@/components/core/MovieCard";
import { Icon } from "@/components/ui/Icon";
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
          contentContainerStyle={{
            paddingBottom: bottomSpace,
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
  return <BrowseMoviesGridContent state={state} />;
};
