export interface StickyItemLayout {
  /** Distance from the start of the scroll content to the item, on its axis. */
  start: number;
  /** Item size along the list axis. */
  size: number;
}

/**
 * How far the item moves along the axis (a negative value moves it back
 * toward the start) to stay inside the viewport. `inset` keeps it clear of
 * the viewport edges, matching the padding on the list.
 */
export const stickyShift = (
  item: StickyItemLayout,
  offset: number,
  viewport: number,
  inset = 0,
): number => {
  "worklet";
  const startEdge = offset + inset;
  const endEdge = offset + viewport - inset;
  if (endEdge <= startEdge) return 0;
  if (item.start < startEdge) return startEdge - item.start;
  if (item.start + item.size > endEdge) {
    return endEdge - (item.start + item.size);
  }
  return 0;
};

/**
 * Scroll offset that centers the active item in the viewport, so a pinned
 * active chip can bring the list back to it when the chip is tapped.
 */
export const stickyRevealOffset = (
  item: StickyItemLayout,
  viewport: number,
): number => Math.max(0, item.start + item.size / 2 - viewport / 2);
