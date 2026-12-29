import { MediaPlayerState, type MediaStatus } from "react-native-google-cast";

export type CastConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export interface CastDeviceInfo {
  id: string;
  friendlyName: string;
}

export const isCastPlaying = (status: MediaStatus | null): boolean => {
  return status?.playerState === MediaPlayerState.PLAYING;
};
