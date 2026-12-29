import {
  MediaPlayerState,
  type MediaStatus,
  type RemoteMediaClient,
} from "react-native-google-cast";
import TorrentDaemon from "~/modules/torrent-daemon";

export interface DaemonFile {
  index?: number;
  path?: string;
  size?: number;
  video?: boolean;
}

export const streamFileName = (
  infoHash: string,
  fileIndex?: number,
): string | null => {
  try {
    const raw = TorrentDaemon.getFiles(infoHash);
    if (!raw) return null;
    const files = JSON.parse(raw) as DaemonFile[];
    if (!Array.isArray(files) || files.length === 0) return null;
    const chosen =
      fileIndex != null
        ? files.find((file) => file.index === fileIndex)
        : undefined;
    const videos = files.filter((file) => file.video !== false);
    const largest = (videos.length > 0 ? videos : files).sort(
      (a, b) => (b.size ?? 0) - (a.size ?? 0),
    )[0];
    const path = (chosen ?? largest)?.path;
    return path ? (path.split("/").pop() ?? null) : null;
  } catch {
    return null;
  }
};

export const isCastBuffering = (status: MediaStatus | null): boolean => {
  return (
    status?.playerState === MediaPlayerState.BUFFERING ||
    status?.playerState === MediaPlayerState.LOADING
  );
};

export const castSeek = (
  client: RemoteMediaClient,
  position: number,
): Promise<void> => {
  return client.seek({ position, resumeState: "play" });
};

export const castSetVolume = (
  client: RemoteMediaClient,
  volume: number,
): Promise<void> => {
  return client.setStreamVolume(volume);
};

export const castSetMuted = (
  client: RemoteMediaClient,
  muted: boolean,
): Promise<void> => {
  return client.setStreamMuted(muted);
};

export const castSetPlaybackRate = (
  client: RemoteMediaClient,
  rate: number,
): Promise<void> => {
  return client.setPlaybackRate(rate);
};

export const castSetSubtitles = (
  client: RemoteMediaClient,
  trackIds: number[],
): Promise<void> => {
  return client.setActiveTrackIds(trackIds);
};
