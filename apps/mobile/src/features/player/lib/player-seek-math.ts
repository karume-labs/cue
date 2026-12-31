import type { TimelineMark } from "@/features/player/lib/timeline-marks";

// The slider track is inset by its thumb radius on each end, while the
// progress bars span the full box. Marks and badges use the same inset so
// they line up with the track and the time they belong to.
export const TRACK_INSET = 10;
// A scrub near a moment slides onto it: how close, in pixels.
const SNAP_PX = 18;

const trackLengthFor = (trackWidth: number) =>
  Math.max(1, trackWidth - TRACK_INSET * 2);

export const trackXAt = (
  time: number,
  span: number,
  trackWidth: number,
): number =>
  trackWidth > 0
    ? TRACK_INSET +
      (Math.min(Math.max(time, 0), span) / span) * trackLengthFor(trackWidth)
    : TRACK_INSET;

export const markLayoutAt = (
  mark: TimelineMark,
  span: number,
  trackWidth: number,
) => {
  const trackLength = trackLengthFor(trackWidth);
  const left = Math.max(
    TRACK_INSET,
    Math.min(
      TRACK_INSET + trackLength,
      TRACK_INSET + (mark.start / span) * trackLength,
    ),
  );
  const width = Math.max(
    3,
    Math.min(
      TRACK_INSET + trackLength - left,
      ((mark.end - mark.start) / span) * trackLength,
    ),
  );
  return { left, width };
};

// Closest mark start to a time, in seconds, or null when nothing is close.
export const snapTargetTime = (
  time: number,
  marks: TimelineMark[],
  span: number,
  trackWidth: number,
): number | null => {
  if (trackWidth <= 0 || marks.length === 0) return null;
  const secondsPerPixel = span / trackWidth;
  let best: number | null = null;
  let bestDistance = SNAP_PX * secondsPerPixel;
  for (const mark of marks) {
    const distance = Math.abs(mark.start - time);
    if (distance < bestDistance) {
      best = mark.start;
      bestDistance = distance;
    }
  }
  return best;
};

export const nearestMarkTime = (
  direction: "prev" | "next",
  marks: TimelineMark[],
  currentTime: number,
): number | null => {
  if (marks.length === 0) return null;
  const starts = marks
    .map((mark) => mark.start)
    .sort((a, b) => a - b)
    .filter((start, index, list) => index === 0 || list[index - 1] !== start);
  if (direction === "next") {
    // A few seconds of slack so the current mark is skipped, not caught.
    return starts.find((start) => start > currentTime + 2) ?? null;
  }
  const before = starts.filter((start) => start < currentTime - 2);
  return before.length > 0 ? before[before.length - 1] : null;
};

// The moment chevrons stay on screen. When there is no moment to jump to, the
// button is dimmed and its tap says why instead of doing nothing.
export const momentDisabledNote = (
  direction: "prev" | "next",
  marks: TimelineMark[],
): string => {
  if (marks.length === 0) {
    return "This episode has no moments yet. Use the Moment button to make one.";
  }
  return direction === "prev"
    ? "There is no earlier moment in this episode."
    : "There is no later moment in this episode.";
};
