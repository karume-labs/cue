import { memo } from "react";
import { EpisodeRowContent } from "@/features/media/components/EpisodeRowContent";
import {
  type EpisodeRowProps,
  useEpisodeRowState,
} from "@/features/media/components/use-episode-row-state";

// The row keeps one action (play) so the episode text keeps its width. The
// other actions live in the "more" sheet.
export const EpisodeRow = memo((props: EpisodeRowProps) => {
  const state = useEpisodeRowState(props);
  return <EpisodeRowContent state={state} />;
});

EpisodeRow.displayName = "EpisodeRow";
