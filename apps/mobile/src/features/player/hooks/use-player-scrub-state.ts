import * as Haptics from "expo-haptics";
import { useState } from "react";
import { useScrubThumbnail } from "@/features/player/hooks/use-scrub-thumbnail";
import {
  clipDisabledNote,
  markLayoutAt,
  nearestMarkTime,
  snapTargetTime,
  TRACK_INSET,
  trackXAt,
} from "@/features/player/lib/player-seek-math";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";

const PREVIEW_WIDTH = 120;

interface UsePlayerScrubStateArgs {
  marks: TimelineMark[];
  duration: number;
  currentTime: number;
  seekTarget?: number | null;
  onSeek: (time: number) => void;
  onControlsInteract: () => void;
  thumbnailSource?: string | null;
}

export const usePlayerScrubState = ({
  marks,
  duration,
  currentTime,
  seekTarget,
  onSeek,
  onControlsInteract,
  thumbnailSource,
}: UsePlayerScrubStateArgs) => {
  // The seek bar only reports a drag position here; the video moves on release.
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  // The timeline time badges are as wide as their text, so each one is
  // measured to keep it centered on its point of the track. The starting
  // sizes match `00:00` and `+10s`, so the first frame is already in place.
  const [scrubBadgeWidth, setScrubBadgeWidth] = useState(56);
  const [seekBadgeWidth, setSeekBadgeWidth] = useState(72);
  const { thumb, thumbLoading } = useScrubThumbnail({
    scrubbing,
    scrubTime,
    thumbnailSource,
  });

  const span = duration > 0 ? duration : 1;
  const trackLength = Math.max(1, trackWidth - TRACK_INSET * 2);
  const trackX = (time: number): number => trackXAt(time, span, trackWidth);
  const previewTime = scrubbing ? scrubTime : currentTime;
  const previewWidth = Math.min(PREVIEW_WIDTH, trackWidth || PREVIEW_WIDTH);
  const previewLeft = Math.max(
    0,
    Math.min(
      trackX(previewTime) - previewWidth / 2,
      Math.max(0, trackWidth - previewWidth),
    ),
  );
  // Both time badges sit on the timeline at the seeked time, centered on it
  // and kept inside the track at the ends, like YouTube's time badge.
  const scrubBadgeLeft = Math.max(
    0,
    Math.min(
      trackWidth - scrubBadgeWidth,
      trackX(scrubTime) - scrubBadgeWidth / 2,
    ),
  );
  const seekBadgeLeft = Math.max(
    0,
    Math.min(
      trackWidth - seekBadgeWidth,
      trackX(seekTarget ?? 0) - seekBadgeWidth / 2,
    ),
  );

  const snapTarget = (time: number): number | null =>
    snapTargetTime(time, marks, span, trackWidth);
  const nearestMark = (direction: "prev" | "next"): number | null =>
    nearestMarkTime(direction, marks, currentTime);
  const jumpToMark = (direction: "prev" | "next") => {
    const target = nearestMark(direction);
    if (target == null) return;
    Haptics.selectionAsync().catch(() => {});
    onSeek(target);
    onControlsInteract();
  };

  const prevClipTarget = nearestMark("prev");
  const nextClipTarget = nearestMark("next");

  const onSlidingStart = (value: number) => {
    setScrubTime(value);
    setScrubbing(true);
    onControlsInteract();
  };
  const onValueChange = (value: number) => {
    // A scrub near a marker slides onto it, like a guide in a design
    // tool, and gives one light tap so the pull is felt.
    const snapped = snapTarget(value);
    if (snapped != null && snapped !== scrubTime) {
      Haptics.selectionAsync().catch(() => {});
      setScrubTime(snapped);
    } else if (snapped == null) {
      setScrubTime(value);
    }
    onControlsInteract();
  };
  const onSlidingComplete = (value: number) => {
    setScrubbing(false);
    const snapped = snapTarget(value) ?? value;
    onSeek(snapped);
    onControlsInteract();
  };

  return {
    scrubbing,
    scrubTime,
    trackWidth,
    setTrackWidth,
    scrubBadgeWidth,
    setScrubBadgeWidth,
    seekBadgeWidth,
    setSeekBadgeWidth,
    thumb,
    thumbLoading,
    span,
    trackInset: TRACK_INSET,
    trackLength,
    previewTime,
    previewWidth,
    previewLeft,
    scrubBadgeLeft,
    seekBadgeLeft,
    marks,
    markLayoutAt,
    prevClipTarget,
    nextClipTarget,
    jumpToMark,
    clipDisabledNote,
    onSlidingStart,
    onValueChange,
    onSlidingComplete,
  };
};
