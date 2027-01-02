import { Film } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { SheetActionHeader } from "@/components/ui/SheetActionHeader";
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
  const details = episode ? (
    <>
      <SheetActionHeader
        title={`Episode ${episode.episodeNumber}`}
        meta={episode.name || `Episode ${episode.episodeNumber}`}
        imageUri={episode.stillUrl}
        icon={Film}
      />
      {overview ? (
        <View className="mt-4">
          <ExpandableText
            // A new episode starts with the short summary again.
            key={episode.id}
            className="text-foreground text-[15px] leading-[22px]"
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
    details,
  };
};

export const useEpisodeActionsSheetStatePart2 = EpisodeActionsSheetStatePart2;
