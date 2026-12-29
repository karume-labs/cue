export type ScrubPhase = "start" | "move" | "end";

export interface QuickScrollBarProps {
  /** Number of items to move through. The bar hides below 8 items. */
  count: number;
  /** Bubble text for a 0-based index while the finger is down. */
  labelForIndex: (index: number) => string;
  /** Called when a drag starts, moves to a new index, and ends. */
  onScrub: (index: number, phase: ScrubPhase) => void;
  /** Shows the bar only while true (for example, while the list is in view). */
  visible?: boolean;
  /** Space kept clear at the top of the screen (status bar, header). */
  topInset?: number;
  /** Space kept clear at the bottom of the screen (tab bar, buttons). */
  bottomInset?: number;
  /** Space kept clear at the right side (safe area, tablet side pane). */
  rightOffset?: number;
}

export const THUMB_HEIGHT = 64;

export const TRACK_PAD = 16;

export const MIN_ITEMS = 8;
