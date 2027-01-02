import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FloatingCounter } from "@/components/core/FloatingCounter";
import { BackButton } from "@/components/ui/BackButton";
import { RefreshControl } from "@/components/ui/RefreshControl";
import { Text } from "@/components/ui/Text";
import { DownloadSettingsSheet } from "@/features/downloads/components/DownloadSettingsSheet";
import { DownloadsScreenContentPart2 } from "@/features/downloads/components/DownloadsScreenContentPart2";
import { DownloadsScreenContentPart3 } from "@/features/downloads/components/DownloadsScreenContentPart3";
import {
  DownloadCardSkeleton,
  MovieDownloadCard,
} from "@/features/downloads/components/MovieDownloadCard";
import type { useDownloadsScreenState } from "@/features/downloads/components/use-downloads-screen-state";
import {
  pauseMovie,
  removeMovie,
  resumeMovie,
  SKELETON_ROWS,
  styles,
} from "@/features/downloads/components/use-downloads-screen-state";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { openAppSettings } from "@/lib/system-settings";

interface DownloadsScreenContentProps {
  state: ReturnType<typeof useDownloadsScreenState>;
}

export const DownloadsScreenContent = ({
  state,
}: DownloadsScreenContentProps) => {
  const {
    activeDownloads,
    activeScrollRef,
    contentBottomSpace,
    counterBottom,
    embedded,
    exportResult,
    handleRefresh,
    highlightedId,
    index,
    itemOffsets,
    refreshing,
    scrollToTarget,
    setExportResult,
    setIndex,
    settingsSheetRef,
  } = state;
  return (
    <SafeAreaView
      edges={embedded ? [] : ["top"]}
      className="flex-1 bg-background"
      style={{ flex: 1 }}
    >
      {!embedded && (
        <View className="flex-row items-center gap-3 px-4 py-3">
          <BackButton />
          <Text variant="title" className="text-foreground">
            Downloads
          </Text>
        </View>
      )}
      {/* Two plain lists with a state switch instead of a native pager: the
          pager mounted two scenes and could delay the first paint of the
          nested Downloads screen. */}
      <DownloadsScreenContentPart2 state={state} />
      {index === 0 ? (
        <View style={styles.page}>
          {activeDownloads.length > 0 ? (
            <ScrollView
              ref={activeScrollRef}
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
                    <DownloadCardSkeleton key={`active-sk-${id}`} progress />
                  ))
                : activeDownloads.map((d) => (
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
                        onPause={pauseMovie}
                        onResume={resumeMovie}
                        onRemove={removeMovie}
                      />
                    </View>
                  ))}
              <View style={{ height: contentBottomSpace }} />
            </ScrollView>
          ) : (
            <View style={styles.empty}>
              <Text className="text-muted-foreground">No active downloads</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.page}>
          <DownloadsScreenContentPart3 state={state} />
        </View>
      )}
      <FloatingCounter
        count={activeDownloads.length}
        bottom={counterBottom}
        onPress={() => {
          setIndex(0);
          requestAnimationFrame(() => {
            activeScrollRef.current?.scrollTo({ y: 0, animated: true });
          });
        }}
        accessibilityLabel={
          activeDownloads.length > 99
            ? "More than 99 active downloads. Show active downloads"
            : `${activeDownloads.length} active ${
                activeDownloads.length === 1 ? "download" : "downloads"
              }. Show active downloads`
        }
      />
      <MessageSheet
        open={exportResult != null}
        title={exportResult?.title ?? ""}
        message={exportResult?.message ?? ""}
        actionLabel={exportResult?.openSettings ? "Open Settings" : "OK"}
        onAction={exportResult?.openSettings ? openAppSettings : undefined}
        onOpenChange={(open) => {
          if (!open) setExportResult(null);
        }}
      />
      <DownloadSettingsSheet ref={settingsSheetRef} />
    </SafeAreaView>
  );
};
