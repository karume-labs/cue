import { View } from "react-native";
import { SIDE_PANE_WIDTH } from "@/components/layout/ResponsivePanes";
import { QuickScrollBar } from "@/components/ui/QuickScrollBar";
import { MediaDetailScreenContentPart5 } from "@/features/media/components/MediaDetailScreenContentPart5";
import type { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";

interface MediaDetailScreenContentProps {
  state: ReturnType<typeof useMediaDetailViewState> & {
    movie: NonNullable<ReturnType<typeof useMediaDetailViewState>["movie"]>;
  };
}

export const MediaDetailScreenContent = ({
  state,
}: MediaDetailScreenContentProps) => {
  const { episodeCount, episodesInView, episodesRef, focusMode, insets } =
    state;
  const { splitPanes } = state;
  return (
    <View className="flex-1 bg-background">
      <MediaDetailScreenContentPart5 state={state} />
      <QuickScrollBar
        count={episodeCount}
        labelForIndex={(index) => episodesRef.current?.labelAt(index) ?? ""}
        onScrub={(index, phase) => episodesRef.current?.jumpTo(index, phase)}
        visible={episodesInView && !focusMode}
        topInset={insets.top + 224}
        bottomInset={insets.bottom + 84}
        rightOffset={insets.right + (splitPanes ? SIDE_PANE_WIDTH : 0)}
      />
    </View>
  );
};
