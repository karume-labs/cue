import { QuickScrollBarContent } from "@/components/ui/QuickScrollBarContent";
import {
  type QuickScrollBarProps,
  useQuickScrollBarState,
} from "@/components/ui/use-quick-scroll-bar-state-2";

export type { ScrubPhase } from "@/components/ui/use-quick-scroll-bar-state-2";

// A slim bar at the right edge, like the fast-scroll handle in a phone app
// drawer. Drag it up or down to move through a long list quickly; a bubble
// shows the item under the finger.
export const QuickScrollBar = (props: QuickScrollBarProps) => {
  const state = useQuickScrollBarState(props);
  const { active } = state;
  if (!active) return null;
  return <QuickScrollBarContent state={state} />;
};
