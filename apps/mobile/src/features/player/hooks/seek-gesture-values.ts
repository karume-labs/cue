import type { RemoteMediaClient } from "react-native-google-cast";
import type { PlaybackState } from "@/features/player/hooks/use-playback-state";

export interface SeekGesturesOptions {
  duration: number;
  currentTime: number;
  isCasting: boolean;
  castClient: RemoteMediaClient | null;
  state: PlaybackState;
}

export const TAP_READOUT_MS = 3000;

// Two double taps this close to each other in the same direction add up.
export const DOUBLE_TAP_CHAIN_MS = TAP_READOUT_MS;

export const DOUBLE_TAP_STEP = 10;

export type SeekDirection = "forward" | "backward";
