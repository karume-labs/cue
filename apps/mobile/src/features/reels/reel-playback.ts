import type { ReelEntry } from "@/features/reels/types";

export interface ReelPlaybackControls {
  entry: ReelEntry;
  isPhoto: boolean;
  ended: boolean;
  paused: boolean;
  rangeStart: number;
  videoRef: { current: { seek: (time: number) => void } | null };
  onRewatch: (entry: ReelEntry) => void;
  onTogglePaused: () => void;
  setEnded: (ended: boolean) => void;
  setPosition: (time: number) => void;
}

// A tap anywhere on the page plays or pauses a video. A photo has no playback
// to toggle. When the moment ended, the tap replays it from the start and
// counts one rewatch instead.
export const toggleReelPlayback = (controls: ReelPlaybackControls) => {
  if (controls.isPhoto) return;
  if (!controls.ended) {
    controls.onTogglePaused();
    return;
  }
  controls.onRewatch(controls.entry);
  controls.setEnded(false);
  controls.setPosition(controls.rangeStart);
  controls.videoRef.current?.seek(controls.rangeStart);
  if (controls.paused) controls.onTogglePaused();
};
