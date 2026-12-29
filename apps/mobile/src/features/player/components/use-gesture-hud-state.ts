import { Gesture } from "react-native-gesture-handler";
import type {
  GestureHudProps,
  GestureHudSide,
} from "@/features/player/components/gesture-hud-state-values";
import { useGestureHudStatePart } from "@/features/player/components/use-use-gesture-hud-state-part";
import { BOOST } from "@/lib/colors";

export {
  clamp,
  DIM_PERCENT,
  iconForLevel,
  KNOB_SIZE,
  TRACK_HEIGHT,
} from "@/features/player/components/gesture-hud-state-values";
export type { GestureHudProps, GestureHudSide };

// A small rounded-md card: the level icon on top, a slim rounded track under
// it. It shows on the edge opposite the swipe, so the thumb never covers the
// thing it is changing: brightness (swiped on the left) shows on the right,
// volume (swiped on the right) shows on the left.
export const HUD_WIDTH = 52;

export const HUD_HEIGHT = 158;

export const CARD_RADIUS = 14; // rounded-md, as every card in the app

export const ICON_BUTTON = 30;

export const ICON_RADIUS = 8; // rounded-xs, as the chips and fields in the app

export const TRACK_WIDTH = 8;

export const EDGE_GAP = 18;

// Above 100% the volume bar is in boost: a deeper purple marks the extra range.
export const BOOST_COLOR = BOOST;

export const useGestureHudState = (props: GestureHudProps) => {
  const { visible } = props;
  const useGestureHudStatePartResult = useGestureHudStatePart(props);
  const { anim, colors, insets } = useGestureHudStatePartResult;
  const { isBrightness, primaryHeight, boostHeight } =
    useGestureHudStatePartResult;
  const { knobBottom, LevelIcon, isMutedOrDim } = useGestureHudStatePartResult;
  const { inBoost, handleInteraction, toggleMuteOrDim } =
    useGestureHudStatePartResult;
  const pan = Gesture.Pan()
    // Wait for a real drag so a tap on the icon reaches its button.
    .minDistance(4)
    .onStart((e) => {
      handleInteraction(e.y);
    })
    .onUpdate((e) => {
      handleInteraction(e.y);
    })
    .runOnJS(true);

  const buttonLabel = isBrightness
    ? isMutedOrDim
      ? "Restore brightness"
      : "Dim screen"
    : isMutedOrDim
      ? "Unmute"
      : "Mute";
  return {
    LevelIcon,
    anim,
    boostHeight,
    buttonLabel,
    colors,
    inBoost,
    insets,
    isBrightness,
    isMutedOrDim,
    knobBottom,
    pan,
    primaryHeight,
    toggleMuteOrDim,
    visible,
  };
};
