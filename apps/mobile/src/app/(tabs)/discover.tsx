import { DiscoverScreenContent } from "@/features/discover/components/DiscoverScreenContent";
import { useDiscoverScreenState } from "@/features/discover/components/use-discover-screen-state";

const DiscoverScreen = () => {
  const state = useDiscoverScreenState();
  return <DiscoverScreenContent state={state} />;
};

export default DiscoverScreen;
