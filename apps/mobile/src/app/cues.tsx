import { useIsFocused } from "expo-router";
import { CuesScreenContent } from "@/features/cues/components/CuesScreenContent";
import { useCuesScreenState } from "@/features/cues/components/use-cues-screen-state";
import { hardwareBack } from "@/lib/navigation";
import { useModalBack } from "@/lib/use-modal-back";

// The Cues screen: the whole shelf, why it exists, and the way out to Settings.
const CuesScreen = () => {
  const state = useCuesScreenState();
  const isFocused = useIsFocused();
  useModalBack(isFocused, hardwareBack);
  return <CuesScreenContent state={state} />;
};

export default CuesScreen;
