import { AttributionsScreenContent } from "@/features/settings/components/AttributionsScreenContent";
import { useAttributionsScreenState } from "@/features/settings/components/use-attributions-screen-state";

// Settings > Karume Labs, opened from the Made by card on About. It holds the
// Karume Labs about, the one permanent list of my other projects, and the
// controls for the quiet credit cards shown at rest moments.
const AttributionsScreen = () => {
  const state = useAttributionsScreenState();
  return <AttributionsScreenContent state={state} />;
};

export default AttributionsScreen;
