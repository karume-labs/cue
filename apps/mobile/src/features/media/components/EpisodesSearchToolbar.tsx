import { EpisodesSearchToolbarContent } from "@/features/media/components/EpisodesSearchToolbarContent";
import {
  type EpisodesSearchToolbarProps,
  useEpisodesSearchToolbarState,
} from "@/features/media/components/EpisodesSearchToolbarState";

// Search bar and one filter icon for the episode list. The sheet holds the
// sort order and the watched state, the two filters that fit episodes.
export const EpisodesSearchToolbar = (props: EpisodesSearchToolbarProps) => {
  const state = useEpisodesSearchToolbarState(props);
  return <EpisodesSearchToolbarContent state={state} />;
};
