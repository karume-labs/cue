import { TmdbGuideScreen } from "@/features/onboarding/components/TmdbGuideScreen";
import { useTmdbGuideState } from "@/features/onboarding/components/use-tmdb-guide-state";

const TmdbGuideRoute = () => {
  const state = useTmdbGuideState();
  return <TmdbGuideScreen state={state} />;
};

export default TmdbGuideRoute;
