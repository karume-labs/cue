import { ScrollView, View } from "react-native";
import { RefreshControl } from "@/components/ui/RefreshControl";
import { Text } from "@/components/ui/Text";
import {
  DownloadCardSkeleton,
  MovieDownloadCard,
} from "@/features/downloads/components/MovieDownloadCard";
import type { useDownloadsScreenState } from "@/features/downloads/components/use-downloads-screen-state";
import {
  removeMovie,
  SKELETON_ROWS,
  styles,
} from "@/features/downloads/components/use-downloads-screen-state";

interface DownloadsScreenContentPart3Props {
  state: ReturnType<typeof useDownloadsScreenState>;
}

export const DownloadsScreenContentPart3 = ({
  state,
}: DownloadsScreenContentPart3Props) => {
  const {
    completedDownloads,
    completedScrollRef,
    contentBottomSpace,
    exportingId,
    handleExport,
    handleRefresh,
    highlightedId,
    itemOffsets,
    refreshing,
    scrollToTarget,
  } = state;
  return (
    <>
      {completedDownloads.length > 0 ? (
        <ScrollView
          ref={completedScrollRef}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              belowSafeArea
            />
          }
        >
          {refreshing
            ? SKELETON_ROWS.map((id) => (
                <DownloadCardSkeleton key={`completed-sk-${id}`} />
              ))
            : completedDownloads.map((d) => (
                <View
                  key={d.id}
                  onLayout={(event) => {
                    itemOffsets.current[d.id] = event.nativeEvent.layout.y;
                    scrollToTarget(d.id);
                  }}
                >
                  <MovieDownloadCard
                    download={d}
                    highlighted={highlightedId === d.id}
                    onExport={handleExport}
                    exporting={exportingId === d.id}
                    onRemove={removeMovie}
                  />
                </View>
              ))}
          <View style={{ height: contentBottomSpace }} />
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Text className="text-muted-foreground">No completed downloads</Text>
        </View>
      )}
    </>
  );
};
