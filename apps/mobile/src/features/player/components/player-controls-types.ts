import type { Animated } from "react-native";
import type { SeekDirection } from "@/features/player/hooks/use-seek-gestures";
import type { TimelineMark } from "@/features/player/lib/timeline-marks";

export interface PlayerControlsProps {
  title: string;
  isPlaying: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  playableDuration: number;
  showControls: boolean;
  rate: number;
  onPlayPause: () => void;
  onReplay: () => void;
  onCycleRate: () => void;
  onSeek: (time: number) => void;
  onBack: () => void;
  onOpenSubtitles: () => void;
  /** Starts clip mode at the current position (G1). */
  onClip?: () => void;
  onOpenEpisodes?: () => void;
  /** Switches to the reels view (or back to the reel it was opened from). */
  onOpenReels?: () => void;
  onPip?: () => void;
  /** Shows the Cast button. */
  showCast?: boolean;
  /** Opens the app's own device list. */
  onOpenCast?: () => void;
  /** True when the video fills the screen and crops the edges. */
  isFill?: boolean;
  onToggleResize?: () => void;
  /** Clips drawn on the seek bar. */
  marks?: TimelineMark[];
  /** True when taps and gestures are locked. */
  locked?: boolean;
  onToggleLock?: () => void;
  /** The video being played, so a scrub can show a still from it. */
  thumbnailSource?: string | null;
  onControlsInteract: () => void;
  /** Target time of the current double-tap or hold seek, for the badge. */
  seekTarget?: number | null;
  seekDelta?: number;
  seekDirection?: SeekDirection;
  seekPillAnim?: Animated.Value;
  seekPillProgress?: Animated.Value;
}
