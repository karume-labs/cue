import type { RemoteMediaClient } from "react-native-google-cast";

// The part of the playback state that seeking needs. The player and the reel
// both pass their own video ref and clock through this shape.
export interface SeekPlaybackState {
  videoRef: { current: { seek: (time: number) => void } | null };
  currentTimeRef: { current: number };
  setCurrentTime: (time: number) => void;
}

export interface SeekGesturesOptions {
  duration: number;
  currentTime: number;
  isCasting: boolean;
  castClient: RemoteMediaClient | null;
  state: SeekPlaybackState;
  /** First second a seek may move to. Default 0. */
  minTime?: number;
  /** Last second a seek may move to. Default the media duration. */
  maxTime?: number;
  /** Seconds moved by one double tap. Default DOUBLE_TAP_STEP. */
  doubleTapStep?: number;
  /** Seconds moved by each hold tick. Default 5. */
  holdStep?: number;
  /** Called after every seek lands, for example to clear the ended moment. */
  onSeek?: (time: number) => void;
}

export const TAP_READOUT_MS = 3000;

// Two double taps this close to each other in the same direction add up.
export const DOUBLE_TAP_CHAIN_MS = TAP_READOUT_MS;

export const DOUBLE_TAP_STEP = 10;

export type SeekDirection = "forward" | "backward";
