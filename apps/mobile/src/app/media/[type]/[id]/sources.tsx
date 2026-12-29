import { SourcesScreenContent } from "@/features/media/components/SourcesScreenContent";
import { useSourcesScreenState } from "@/features/media/components/use-sources-screen-state";

const SourcesScreen = () => {
  const state = useSourcesScreenState();
  return <SourcesScreenContent state={state} />;
};

export default SourcesScreen;
