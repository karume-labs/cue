import { ReelSlideContent } from "@/features/reels/ReelSlideContent";
import {
  type ReelSlideProps,
  useReelSlideState,
} from "@/features/reels/use-reel-slide-state";

// One page of the reel: the moment filling the screen, its details at the
// bottom left, and two actions at the bottom right. A tap plays or pauses, and
// a double tap likes the moment the way a short video app does. When the
// moment ends, the page stops on its last frame and shows a button to watch
// the whole title instead of looping the moment.
export const ReelSlide = (props: ReelSlideProps) => {
  const state = useReelSlideState(props);
  return <ReelSlideContent state={state} />;
};
