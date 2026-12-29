import { ScreenTipContent } from "@/features/onboarding/components/ScreenTipContent";
import {
  type ScreenTipProps,
  useScreenTipState,
} from "@/features/onboarding/components/use-screen-tip-state";

// A short note on the screen it talks about. It shows the first time the user
// reaches this place and never again, so the guidance is where the work is.
// The note sits over the content and never blocks the whole screen.
export const ScreenTip = (props: ScreenTipProps) => {
  const state = useScreenTipState(props);
  const { visible } = state;
  if (!visible) return null;
  return <ScreenTipContent state={state} />;
};
