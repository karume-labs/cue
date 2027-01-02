import {
  useCompetingGestures,
  useLongPressGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from "react-native-gesture-handler";
import type { GestureLayerProps } from "@/features/player/components/gesture-layer-helpers";
import {
  DOUBLE_TAP_WINDOW_MS,
  PINCH_FILL_SCALE,
  PINCH_FIT_SCALE,
  PINCH_TAP_GUARD_MS,
} from "@/features/player/components/gesture-layer-helpers";
import { useGestureLayerStatePart2 } from "@/features/player/components/use-use-gesture-layer-state-part-2";

export type {
  GestureLayerProps,
  SwipeSide,
} from "@/features/player/components/gesture-layer-helpers";
export {
  clamp,
  DOUBLE_TAP_WINDOW_MS,
  MAX_PERCENT,
  maxPercentFor,
  PINCH_FILL_SCALE,
  PINCH_FIT_SCALE,
  PINCH_TAP_GUARD_MS,
  SWIPE_TRAVEL_FRACTION,
  SWIPE_TRAVEL_MAX,
  SWIPE_TRAVEL_MIN,
  TOP_PULL_GUARD,
} from "@/features/player/components/gesture-layer-helpers";

export const useGestureLayerState = (props: GestureLayerProps) => {
  const disableSwipe = props.disableSwipe ?? false;
  const useGestureLayerStatePart2Result = useGestureLayerStatePart2(props);
  const { onSingleTap, onCenterTap, onDoubleTapLeft } =
    useGestureLayerStatePart2Result;
  const { onDoubleTapRight, onControlsInteract, onLongPressStart } =
    useGestureLayerStatePart2Result;
  const { onLongPressEnd, onPinch, width } = useGestureLayerStatePart2Result;
  const { pinchActiveRef, longPressActiveRef, pan } =
    useGestureLayerStatePart2Result;
  const { lastTapAt, pendingTap, pinchAt } = useGestureLayerStatePart2Result;
  const handlePress = (pageX: number) => {
    if (Date.now() - pinchAt.current < PINCH_TAP_GUARD_MS) return;
    const now = Date.now();
    const inMiddle = pageX > width / 3 && pageX < (width * 2) / 3;

    if (now - lastTapAt.current < DOUBLE_TAP_WINDOW_MS) {
      lastTapAt.current = 0;
      if (pendingTap.current) {
        clearTimeout(pendingTap.current);
        pendingTap.current = null;
      }
      onControlsInteract();
      if (inMiddle) {
        // Double tap in the middle plays or pauses. A single tap never does.
        onCenterTap();
        return;
      }
      if (pageX < width / 2) onDoubleTapLeft();
      else onDoubleTapRight();
      return;
    }

    lastTapAt.current = now;
    pendingTap.current = setTimeout(() => {
      pendingTap.current = null;
      // The pinch may have started while this tap was waiting out the double
      // tap window; a tap that resolves during one does nothing.
      if (Date.now() - pinchAt.current < PINCH_TAP_GUARD_MS) return;
      // A single tap anywhere on free space only shows or hides the controls.
      onSingleTap();
    }, DOUBLE_TAP_WINDOW_MS);
  };

  const longPress = useLongPressGesture({
    minDuration: 350,
    maxDistance: disableSwipe ? 12 : Number.MAX_SAFE_INTEGER,
    onActivate: (e) => {
      // A resting second finger must not refuse a one-finger rewind, but a
      // pinch that has already begun must not seek while it zooms.
      if (pinchActiveRef.current) return;
      longPressActiveRef.current = true;
      onLongPressStart(e.x < width / 2 ? "backward" : "forward");
    },
    onDeactivate: () => {
      if (!longPressActiveRef.current) return;
      longPressActiveRef.current = false;
      onLongPressEnd();
    },
    onFinalize: () => {
      if (!longPressActiveRef.current) return;
      longPressActiveRef.current = false;
      onLongPressEnd();
    },
    runOnJS: true,
  });

  // Spread the fingers and the picture fills the screen, squeeze them and it
  // fits inside it again - the same setting as the Fit/Fill button, so the two
  // never disagree. The direction decides; a pinch that ends where it started
  // changes nothing.
  const pinch = usePinchGesture({
    enabled: !disableSwipe,
    onActivate: () => {
      pinchActiveRef.current = true;
      pinchAt.current = Date.now();
      // A hold-to-seek that is already running stops here: the second finger
      // joined to zoom, not to keep skipping through the video.
      onLongPressEnd();
      onControlsInteract();
    },
    onUpdate: () => {
      // Keep the tap guard fresh for as long as the fingers are moving.
      pinchAt.current = Date.now();
    },
    onDeactivate: (e) => {
      pinchAt.current = Date.now();
      if (e.scale >= PINCH_FILL_SCALE) onPinch("fill");
      else if (e.scale <= PINCH_FIT_SCALE) onPinch("fit");
    },
    onFinalize: () => {
      // Only a pinch that really ran owns the taps that follow it. A handler
      // that gave up before it began must not swallow a normal tap, so the
      // guard is set only when this pinch had claimed the contact.
      if (pinchActiveRef.current) pinchAt.current = Date.now();
      pinchActiveRef.current = false;
    },
    runOnJS: true,
  });

  // pan and longPress race each other: whichever activates first wins, so a
  // swipe (movement) never also triggers hold-to-seek, and a hold (time) never
  // also triggers a swipe. They stay simultaneous with the taps so the single
  // tap still fires immediately instead of waiting ~300ms for the double tap to
  // fail; the timestamp guard above keeps a double-tap's second tap from also
  // toggling the controls. The pinch runs alongside both instead of racing
  // them: a swipe can be well underway when the second finger lands, and a
  // race would hand the contact to whichever noticed first. It claims the
  // contact through `pinchActiveRef`, which the other two give way to.
  const competing = useCompetingGestures(pan, longPress);
  const composed = useSimultaneousGestures(competing, pinch);
  return { composed, handlePress };
};
