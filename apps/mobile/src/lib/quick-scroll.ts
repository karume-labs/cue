// Math for the quick-scroll bar. The bar is a vertical rail: the finger Y
// inside the rail maps to an index in the list. The thumb never leaves the
// rail, so the first item sits at the top pad and the last at the bottom pad.

/**
 * Returns the 0-based list index for a finger Y measured from the top of the
 * rail. `railHeight` includes the top and bottom pads.
 */
export const quickScrollIndexAt = (
  offsetY: number,
  railHeight: number,
  thumbHeight: number,
  count: number,
  pad: number,
): number => {
  if (count <= 1) return 0;
  const travel = railHeight - pad * 2 - thumbHeight;
  if (travel <= 0) return 0;
  const centered = offsetY - pad - thumbHeight / 2;
  const clamped = Math.min(Math.max(centered, 0), travel);
  return Math.round((clamped / travel) * (count - 1));
};

/**
 * Returns the top of the thumb inside the rail for an index.
 */
export const quickScrollThumbTop = (
  index: number,
  count: number,
  railHeight: number,
  thumbHeight: number,
  pad: number,
): number => {
  const travel = Math.max(0, railHeight - pad * 2 - thumbHeight);
  if (count <= 1) return pad;
  const fraction = Math.min(Math.max(index / (count - 1), 0), 1);
  return pad + fraction * travel;
};
