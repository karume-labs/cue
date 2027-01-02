import { forwardRef } from "react";
import { SeasonEpisodesSectionContent } from "@/features/media/components/SeasonEpisodesSectionContent";
import type {
  SeasonEpisodesSectionHandle,
  SeasonEpisodesSectionProps,
} from "@/features/media/components/SeasonEpisodesSectionState";
import { useSeasonEpisodesSectionState } from "@/features/media/components/SeasonEpisodesSectionState";

export type {
  EpisodeStatusFilter,
  SeasonEpisodesSectionHandle,
  SortKey,
} from "@/features/media/components/SeasonEpisodesSectionState";
export {
  EpisodeRowSkeleton,
  SORT_LABELS,
} from "@/features/media/components/SeasonEpisodesSectionState";

import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { OpenSourcesButton } from "@/features/media/components/OpenSourcesButton";
import {
  EpisodeRowSkeleton,
  SKELETON_ROWS,
} from "@/features/media/components/SeasonEpisodesSectionState";

export const SeasonEpisodesSection = forwardRef<
  SeasonEpisodesSectionHandle,
  SeasonEpisodesSectionProps
>((props, ref) => {
  const state = useSeasonEpisodesSectionState(props, ref);
  const { episodes, isLoading, movie, season } = state;
  if (isLoading) {
    return (
      <View>
        {SKELETON_ROWS.map((row) => (
          <EpisodeRowSkeleton key={`skeleton-row-${row}`} />
        ))}
      </View>
    );
  }
  if (!episodes || episodes.length === 0) {
    return (
      <View className="items-center justify-center px-8 py-10 gap-2">
        <Text className="text-foreground font-bold text-[17px] leading-[24px]">
          No episode info
        </Text>
        <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
          TMDB didn't return episode metadata for Season {season}. You can still
          pick a source from the full list.
        </Text>
        {movie && <OpenSourcesButton movie={movie} season={season} />}
      </View>
    );
  }
  return <SeasonEpisodesSectionContent state={state} />;
});

SeasonEpisodesSection.displayName = "SeasonEpisodesSection";
