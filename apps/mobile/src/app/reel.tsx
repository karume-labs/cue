import { useIsFocused } from "expo-router";
import { ReelScreenContent } from "@/features/reels/components/ReelScreenContent";
import { useReelScreenState } from "@/features/reels/components/use-reel-screen-state";
import { hardwareBack } from "@/lib/navigation";
import { useModalBack } from "@/lib/use-modal-back";

// The moments the user kept, one moment per page, the way a short video app
// shows them: swipe up for the next one, tap to pause, double tap to like.
// The same moment opens in the full player from the button at the right.
const ReelScreen = () => {
  const state = useReelScreenState();
  const isFocused = useIsFocused();
  useModalBack(isFocused, () => {
    state.stopAll();
    hardwareBack();
  });
  return <ReelScreenContent state={state} />;
};

export default ReelScreen;
