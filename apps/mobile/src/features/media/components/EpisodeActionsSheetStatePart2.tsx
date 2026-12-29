import type { ForwardedRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { Text } from "@/components/ui/Text";
import { useEpisodeActionsSheetStatePart } from "@/features/media/components/EpisodeActionsSheetStatePart";
import type { EpisodeActionsSheetProps } from "@/features/media/components/episode-actions-sheet-props";

export const EpisodeActionsSheetStatePart2 = (
  props: EpisodeActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const { episode, onPlay, onClose } = props;
  const useEpisodeActionsSheetStatePartResult = useEpisodeActionsSheetStatePart(
    props,
    ref,
  );
  const { colors, sheetBottom, compact } =
    useEpisodeActionsSheetStatePartResult;
  const { actionsInScroll, snapPoints, renderBackdrop } =
    useEpisodeActionsSheetStatePartResult;
  const { run, actions, overview } = useEpisodeActionsSheetStatePartResult;
  const { hasOtherActions } = useEpisodeActionsSheetStatePartResult;
  const details = episode ? (
    <>
      <Text className="text-[22px] leading-[28px] font-bold text-foreground">
        Episode {episode.episodeNumber}
      </Text>
      <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1 mb-4">
        {episode.name || `Episode ${episode.episodeNumber}`}
      </Text>
      {overview ? (
        <View className="mb-2 rounded-md border border-border/60 bg-muted/40 p-3">
          <ExpandableText
            // A new episode starts with the short summary again.
            key={episode.id}
            className="text-foreground text-[14px] leading-[20px]"
            collapsedLines={3}
            toggleClassName="mt-2 self-start"
            moreAccessibilityLabel="Read more summary"
            lessAccessibilityLabel="Show less summary"
          >
            {overview}
          </ExpandableText>
        </View>
      ) : null}
    </>
  ) : null;

  // A short window puts the actions in the scroll area, so every action
  // scrolls into view instead of going under the screen edge.
  return {
    onPlay,
    onClose,
    colors,
    sheetBottom,
    compact,
    actionsInScroll,
    snapPoints,
    renderBackdrop,
    run,
    actions,
    hasOtherActions,
    details,
  };
};

export const useEpisodeActionsSheetStatePart2 = EpisodeActionsSheetStatePart2;
