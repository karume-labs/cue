// Marks drawn on the player seek bar: one per clip of this episode, above the
// bar in the clip colour. A clip always has a length, so every mark has one.

export interface TimelineMark {
  start: number;
  end: number;
}

interface MarkInput {
  start: number;
  end?: number | null;
}

const safe = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

// Keeps only the marks that are inside the video, and cuts the ones that run
// past the end. A starting point at or after the end is dropped.
export const buildTimelineMarks = (params: {
  clips: MarkInput[];
  duration: number;
}): TimelineMark[] => {
  const { clips, duration } = params;
  if (!(duration > 0)) return [];
  const marks: TimelineMark[] = [];
  for (const clip of clips) {
    const start = safe(clip.start);
    if (start >= duration) continue;
    const end = Math.min(duration, Math.max(start, safe(clip.end ?? start)));
    marks.push({ start, end });
  }
  return marks;
};
