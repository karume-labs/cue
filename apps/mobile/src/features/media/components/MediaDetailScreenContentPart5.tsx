import { useCallback } from "react";
import { StatusBar, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { MediaRow } from "@/components/core/MediaRow";
import { ResponsivePanes } from "@/components/layout/ResponsivePanes";
import { MediaDetailScreenContentPart2 } from "@/features/media/components/MediaDetailScreenContentPart2";
import { MediaDetailScreenContentPart3 } from "@/features/media/components/MediaDetailScreenContentPart3";
import { MediaDetailScreenContentPart4 } from "@/features/media/components/MediaDetailScreenContentPart4";
import { MediaHero } from "@/features/media/components/MediaHero";
import { MediaPosterFocus } from "@/features/media/components/MediaPosterFocus";
import { MediaDetailScrollContext } from "@/features/media/components/media-detail-scroll-context";
import type { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";
import { MessageSheet } from "@/features/shared/components/MessageSheet";
import { router } from "@/lib/navigation";
import { openAppSettings } from "@/lib/system-settings";

interface MediaDetailScreenContentPart5Props {
  state: ReturnType<typeof useMediaDetailViewState> & {
    movie: NonNullable<ReturnType<typeof useMediaDetailViewState>["movie"]>;
  };
}

export const MediaDetailScreenContentPart5 = ({
  state,
}: MediaDetailScreenContentPart5Props) => {
  const {
    exportResult,
    focusMode,
    handlePullRefresh,
    insets,
    isRecsLoading,
    isRefetching,
    mediaType,
    moreLikeThis,
    movie,
    scrollRef,
    scrollViewHeight,
    scrollY,
    setExportResult,
    setFocusMode,
    setTopScrolled,
    tmdbId,
    topScrolledRef,
    updateEpisodesInView,
  } = state;
  const scrollOffset = useSharedValue(0);
  const handleMainScroll = useCallback(
    (y: number, viewHeight: number) => {
      scrollY.current = y;
      scrollViewHeight.current = viewHeight;
      updateEpisodesInView();
      const next = y > 140;
      if (next !== topScrolledRef.current) {
        topScrolledRef.current = next;
        setTopScrolled(next);
      }
    },
    [
      scrollY,
      scrollViewHeight,
      updateEpisodesInView,
      topScrolledRef,
      setTopScrolled,
    ],
  );
  if (focusMode) {
    return (
      <MediaPosterFocus movie={movie} onExit={() => setFocusMode(false)} />
    );
  }
  return (
    <View
      className="flex-1"
      style={{ paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <StatusBar barStyle="light-content" />

      <MediaDetailScreenContentPart2 state={state} />

      {/* Wide screens put "More Like This" in its own scrolling pane beside
          the title details; narrower windows stack it under the main column. */}
      <MediaDetailScrollContext.Provider value={scrollOffset}>
        <ResponsivePanes
          mainRef={scrollRef}
          refreshing={isRefetching}
          onRefresh={handlePullRefresh}
          mainScrollOffset={scrollOffset}
          onMainScroll={handleMainScroll}
          main={
            <>
              <MediaHero movie={movie} />

              <MediaDetailScreenContentPart3 state={state} />
            </>
          }
          side={
            isRecsLoading || moreLikeThis.items.length > 0 ? (
              <View className="pt-6 mb-8">
                <MediaRow
                  title="More Like This"
                  movies={moreLikeThis.items}
                  cueIds={moreLikeThis.cues}
                  loading={isRecsLoading}
                  onSeeAll={() =>
                    router.push(`/similar/${mediaType}/${tmdbId}` as never)
                  }
                />
              </View>
            ) : null
          }
        />
      </MediaDetailScrollContext.Provider>
      {/* The main actions stay pinned to the bottom of the screen. */}
      <MediaDetailScreenContentPart4 state={state} />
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
    </View>
  );
};
