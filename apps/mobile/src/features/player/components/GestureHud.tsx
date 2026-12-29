import { GestureHudContent } from "@/features/player/components/GestureHudContent";
import {
  type GestureHudProps,
  useGestureHudState,
} from "@/features/player/components/use-gesture-hud-state";

export type { GestureHudSide } from "@/features/player/components/use-gesture-hud-state";

// Shown while swiping: brightness on the right edge, volume on the left edge.
// The fill follows the level; a tap on the icon mutes the sound or dims the
// screen, and a second tap puts the level back.
export const GestureHud = (props: GestureHudProps) => {
  const state = useGestureHudState(props);
  return <GestureHudContent state={state} />;
};
