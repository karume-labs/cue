import { forwardRef } from "react";
import { EpisodesSectionContent } from "@/features/media/components/EpisodesSectionContent";
import type { SeasonEpisodesSectionHandle } from "@/features/media/components/SeasonEpisodesSection";
import {
  type EpisodesSectionProps,
  useEpisodesSectionState,
} from "@/features/media/components/use-episodes-section-state";

// Season chips + the shared episode list for the currently selected season.
export const EpisodesSection = forwardRef<
  SeasonEpisodesSectionHandle,
  EpisodesSectionProps
>((props, ref) => {
  const state = useEpisodesSectionState(props, ref);
  return <EpisodesSectionContent state={state} />;
});

EpisodesSection.displayName = "EpisodesSection";
