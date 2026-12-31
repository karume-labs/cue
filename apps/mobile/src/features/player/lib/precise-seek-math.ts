import { TRACK_INSET } from "@/features/player/lib/player-seek-math";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";

// Pull-up precise seeking: finger thresholds, strip size and the filmstrip
// time mapping. Strip cells show the frame at each step; time is the scroll
// position divided by the cell width, so scrolling is linear in time.

export const PULL_START_PX = 10;
export const SNAP_OPEN_FRACTION = 0.4;
export const FLICK_VELOCITY = 350;
export const CELL_WIDTH = 88;
export const CELL_HEIGHT = 62;
export const STEP_SECONDS = 2;
export const PRECISE_STEP_SECONDS = 1;
export const SWIPE_CLOSE_PX = 56;
export const SWIPE_CLOSE_VELOCITY = 600;
export const LOAD_WINDOW_CELLS = 4;

export type PreciseSeekMode = "closed" | "pulling" | "open" | "closing";

export interface FinishPullArgs {
  pullPx: number;
  velocityY: number;
  time: number;
}

export interface CellMarkLayout {
  segments: { left: number; width: number }[];
  pins: { left: number }[];
}

export const clampNumber = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export const clampTime = (time: number, duration: number): number => {
  if (!Number.isFinite(time)) return 0;
  const limit = duration > 0 ? duration : 0;
  return clampNumber(time, 0, limit);
};

export const preciseStripHeight = (
  windowHeight: number,
  bottomInset: number,
): number =>
  Math.round(clampNumber(windowHeight * 0.34, 124, 172)) + bottomInset;

export const shouldOpenPrecise = (
  pullPx: number,
  velocityY: number,
  stripHeight: number,
): boolean =>
  stripHeight > 0 &&
  (pullPx >= stripHeight * SNAP_OPEN_FRACTION || velocityY <= -FLICK_VELOCITY);

export const cellCountFor = (duration: number): number =>
  duration > 0 ? Math.ceil(duration / STEP_SECONDS) + 1 : 1;

export const cellTimeAt = (index: number, duration: number): number =>
  clampTime(index * STEP_SECONDS, duration);

export const offsetForTime = (time: number, duration: number): number => {
  const offset = (clampTime(time, duration) / STEP_SECONDS) * CELL_WIDTH;
  const maxOffset = Math.max(0, cellCountFor(duration) - 1) * CELL_WIDTH;
  return Math.min(offset, maxOffset);
};

export const timeForOffset = (offset: number, duration: number): number =>
  clampTime((Math.max(0, offset) / CELL_WIDTH) * STEP_SECONDS, duration);

export const stepTime = (
  time: number,
  deltaSeconds: number,
  duration: number,
): number => clampTime(time + deltaSeconds, duration);

export const timeAtTrackX = (
  x: number,
  span: number,
  trackWidth: number,
): number => {
  const length = Math.max(1, trackWidth - TRACK_INSET * 2);
  const ratio = clampNumber((x - TRACK_INSET) / length, 0, 1);
  return clampTime(ratio * span, span);
};

// Where a moment falls inside one filmstrip cell: the range highlight segments
// and the pin at its start. Cells span half a step either side of their time.
export const cellMarkLayout = (
  marks: TimelineMark[],
  index: number,
  duration: number,
): CellMarkLayout => {
  const center = index * STEP_SECONDS;
  const startTime = center - STEP_SECONDS / 2;
  const endTime = center + STEP_SECONDS / 2;
  const toLocal = (time: number) =>
    CELL_WIDTH / 2 + ((time - center) / STEP_SECONDS) * CELL_WIDTH;
  const segments: CellMarkLayout["segments"] = [];
  const pins: CellMarkLayout["pins"] = [];
  for (const mark of marks) {
    const start = clampTime(mark.start, duration);
    const end = clampTime(Math.max(mark.end, mark.start), duration);
    if (end <= startTime || start >= endTime) continue;
    const left = Math.max(0, toLocal(start));
    const right = Math.min(CELL_WIDTH, toLocal(end));
    if (right > left) segments.push({ left, width: right - left });
    if (start >= startTime && start < endTime) {
      pins.push({ left: clampNumber(toLocal(start), 0, CELL_WIDTH) });
    }
  }
  return { segments, pins };
};
