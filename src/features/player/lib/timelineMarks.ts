// Marks drawn on the player seek bar: one colour for clips, one for
// highlights. A highlight can be a single moment, so it can have no length.

export type TimelineMarkKind = "clip" | "highlight";

export interface TimelineMark {
  kind: TimelineMarkKind;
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
  highlights: MarkInput[];
  duration: number;
}): TimelineMark[] => {
  const { clips, highlights, duration } = params;
  if (!(duration > 0)) return [];
  const marks: TimelineMark[] = [];
  const add = (kind: TimelineMarkKind, input: MarkInput) => {
    const start = safe(input.start);
    if (start >= duration) return;
    const end = Math.min(duration, Math.max(start, safe(input.end ?? start)));
    marks.push({ kind, start, end });
  };
  for (const clip of clips) add("clip", clip);
  for (const highlight of highlights) add("highlight", highlight);
  return marks;
};
