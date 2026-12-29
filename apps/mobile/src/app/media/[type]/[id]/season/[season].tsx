import { EpisodeSeasonScreenContent } from "@/features/media/components/EpisodeSeasonScreenContent";
import { useEpisodeSeasonScreenState } from "@/features/media/components/use-episode-season-screen-state";

const EpisodeSeasonScreen = () => {
  const state = useEpisodeSeasonScreenState();
  return <EpisodeSeasonScreenContent state={state} />;
};

export default EpisodeSeasonScreen;
