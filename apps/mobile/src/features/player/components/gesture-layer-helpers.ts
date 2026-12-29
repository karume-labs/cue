// Two taps inside this window at the same spot are treated as a double-tap, so
// the second tap must not toggle the controls on top of the first one.
export const DOUBLE_TAP_WINDOW_MS = 250;

// Swipes map to a VLC-style 0-200% range. The native brightness/volume APIs
// only accept 0-1, so anything above 100% shows on the HUD but is clamped when
// written to the OS.
export const MAX_PERCENT = 200;

// A swipe that starts in the top band is a pull-down for the status bar, so it
// must not change a level. The band covers the status bar plus a finger margin.
export const TOP_PULL_GUARD = 48;

// Finger travel that sweeps the full 0-200% range. This is less than half the
// screen height, so one short swipe changes the level by a useful step instead
// of needing a long drag across most of the screen.
export const SWIPE_TRAVEL_FRACTION = 0.45;

export const SWIPE_TRAVEL_MIN = 160;

export const SWIPE_TRAVEL_MAX = 240;

// A pinch that only jitters must not flip the picture, so the fingers have to
// spread or squeeze by this much before the mode changes.
export const PINCH_FILL_SCALE = 1.1;

export const PINCH_FIT_SCALE = 0.9;

// The fingers of a pinch lift as taps. They belong to the pinch, so a tap that
// lands this soon after one does not toggle the controls.
export const PINCH_TAP_GUARD_MS = 400;

export type SwipeSide = "brightness" | "volume";

export interface GestureLayerProps {
  /** Single tap on free space: show or hide the controls. */
  onSingleTap: () => void;
  /** Double tap in the middle third of the screen (play/pause). */
  onCenterTap: () => void;
  onDoubleTapLeft: () => void;
  onDoubleTapRight: () => void;
  onControlsInteract: () => void;
  onLongPressStart: (direction: "forward" | "backward") => void;
  onLongPressEnd: () => void;
  onSwipeStart: (side: SwipeSide, percent: number) => void;
  onSwipeUpdate: (percent: number) => void;
  onSwipeEnd: () => void;
  /** Spread or squeeze: the picture should fill the screen or fit inside it. */
  onPinch: (mode: "fit" | "fill") => void;
  /** Called instead of opening a system screen when brightness is not allowed. */
  onBrightnessBlocked?: () => void;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

// Brightness stops at 100%; volume goes to 200% for the boost range.
export const maxPercentFor = (side: SwipeSide) =>
  side === "brightness" ? 100 : MAX_PERCENT;
