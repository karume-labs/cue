import {
  type MediaLoadRequest,
  MediaPlayerState,
  type MediaStatus,
  MediaStreamType,
  type RemoteMediaClient,
} from "react-native-google-cast";
import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import { getDownloadsStoragePath } from "@/services/StorageLocation";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

// ── Cast state types ─────────────────────────────────────────

export type CastConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export interface CastDeviceInfo {
  id: string;
  friendlyName: string;
}

// ── URL resolution ───────────────────────────────────────────
// The Chromecast receiver needs an HTTP URL on the LAN. The Go daemon
// serves content via a token-gated server bound to 0.0.0.0.

let lanServing = false;
// True from the moment a TV connects until the session ends. The TV reads the
// video from this phone, so the server and the torrent must stay up meanwhile,
// even while the app is in the background.
let castingActive = false;

/** Tells the service whether a TV is playing from this phone. */
export const setCastingActive = (active: boolean): void => {
  castingActive = active;
};

async function ensureLanServing(): Promise<void> {
  if (lanServing) return;
  const storagePath = getDownloadsStoragePath();
  try {
    await TorrentDaemon.startLanServing(storagePath);
    lanServing = true;
    console.info("[cast] LAN server started");
  } catch (error) {
    console.warn("[cast] LAN server failed", error);
    throw error;
  }
}

/**
 * The same URL, on the address a TV on this network can open. The daemon binds
 * every interface but names the host itself, and on some phones it can only
 * name loopback, which no TV can reach.
 */
function forDevice(url: string): string {
  if (!url.includes("127.0.0.1")) return url;
  try {
    const ip = TorrentDaemon.getLanIP();
    if (typeof ip === "string" && ip.length > 0) {
      return url.replace("127.0.0.1", ip);
    }
  } catch {
    // An older build of the module has no such call.
  }
  return url;
}

export async function stopLanServing(): Promise<void> {
  if (!lanServing) return;
  // A cast session keeps the server up: the caller here is a screen that goes
  // away, not the end of the cast. The session end stops it.
  if (castingActive) return;
  await TorrentDaemon.stopLanServing();
  lanServing = false;
}

/**
 * A URL the TV can open, with the container it must expect. The TV picks its
 * player from this type, so a wrong one (an MKV named as an MP4) fails to load.
 */
export interface CastSource {
  url: string;
  contentType: string;
  fileName: string | null;
}

/** One file of a torrent, as the daemon describes it. */
interface DaemonFile {
  index?: number;
  path?: string;
  size?: number;
  video?: boolean;
}

/**
 * The name of the file the daemon streams: the chosen file of a pack, or the
 * largest video file when the caller did not choose one. The name is only used
 * to tell the TV the real container, so an unknown name is not an error.
 */
function streamFileName(infoHash: string, fileIndex?: number): string | null {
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
}

/**
 * Resolves a LAN-reachable source for a streaming torrent.
 * Starts the LAN server if needed and returns the full URL with auth token.
 */
export async function resolveStreamCastURL(
  magnet: string,
  hash: string,
  fileIndex?: number,
): Promise<CastSource> {
  await ensureLanServing();

  // The daemon keys its streams by the lower-case info hash, and the route can
  // carry the hash in upper case.
  const infoHash = hash.toLowerCase();

  // Ensure the torrent is being served locally (the phone needs to have
  // an active stream reader so the Chromecast can pull bytes through it).
  let lanURL = TorrentDaemon.getLanStreamURL(infoHash);
  if (!lanURL) {
    // Start a new stream - this returns the localhost URL, but the LAN
    // server can proxy through the same stream entry. The file is the one the
    // phone plays: the episode the route chose, or the torrent's largest
    // video file.
    if (fileIndex != null) {
      await TorrentDaemon.streamTorrentFile(magnet, fileIndex);
    } else {
      await TorrentDaemon.streamTorrent(magnet);
    }
    lanURL = TorrentDaemon.getLanStreamURL(infoHash);
  }

  if (!lanURL) {
    throw new Error("Could not resolve LAN stream URL");
  }
  const url = forDevice(lanURL);
  if (url.includes("127.0.0.1")) {
    // No address on the local network: a TV can never open this URL.
    throw new Error(
      "The phone is not on a Wi-Fi network. Connect the phone and the TV to the same Wi-Fi.",
    );
  }
  const fileName = streamFileName(infoHash, fileIndex);
  console.info(
    `[cast] stream url ready ${url} (${fileName ?? "unknown file"})`,
  );
  return { url, contentType: contentTypeForName(fileName), fileName };
}

/**
 * Resolves a LAN-reachable source for a downloaded file.
 */
export function resolveFileCastURL(filePath: string): CastSource {
  // File serving is synchronous - the LAN server serves files directly.
  const url = forDevice(TorrentDaemon.getLanFileURL(filePath));
  const fileName = filePath.split("/").pop() ?? null;
  return { url, contentType: contentTypeForName(fileName), fileName };
}

/**
 * The container type for a file name. This matches what the daemon sends in
 * its own replies, so the TV is told the truth about the file.
 */
export function contentTypeForName(name: string | null): string {
  const ext = name?.toLowerCase().split(".").pop();
  switch (ext) {
    case "mp4":
    case "m4v":
    case "mov":
      return "video/mp4";
    case "mkv":
      return "video/x-matroska";
    case "webm":
      return "video/webm";
    case "avi":
      return "video/x-msvideo";
    case "ts":
      return "video/mp2t";
    case "flv":
      return "video/x-flv";
    default:
      return "video/mp4";
  }
}

// ── Media loading ────────────────────────────────────────────

export interface CastMediaOptions {
  movie: Movie;
  url: string;
  /** The real container of the file; the URL itself has no extension. */
  contentType?: string;
  subtitleTracks?: SubtitleTrackOption[];
  startTime?: number;
}

/**
 * Builds a MediaLoadRequest from the movie metadata and resolved URL.
 */
export function buildMediaRequest(options: CastMediaOptions): MediaLoadRequest {
  const { movie, url, contentType, subtitleTracks, startTime } = options;

  return {
    autoplay: true,
    startTime: startTime ?? 0,
    mediaInfo: {
      contentUrl: url,
      contentType: contentType ?? guessContentType(url),
      streamType: MediaStreamType.BUFFERED,
      streamDuration: movie.runtime * 60,
      metadata: {
        type: "movie",
        title: movie.title,
        studio: movie.year ? String(movie.year) : undefined,
        images: movie.large_cover_image
          ? [{ url: movie.large_cover_image }]
          : undefined,
      },
      // Subtitle tracks are passed as media tracks so the receiver can
      // display them. These are text tracks only - the Default Media
      // Receiver supports subtitle text tracks natively.
      mediaTracks: subtitleTracks
        ?.filter((t) => t.id !== "off")
        .map((t, i) => ({
          id: i + 1,
          type: "text" as const,
          subtype: "subtitles" as const,
          name: t.label,
          contentId: t.detail ?? "",
          language: "",
        })),
    },
  };
}

function guessContentType(url: string): string {
  // A query string can follow the name; it is not part of the extension.
  const path = url.split("?")[0] ?? url;
  const ext = path.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "mp4":
    case "m4v":
      return "video/mp4";
    case "mkv":
      return "video/x-matroska";
    case "webm":
      return "video/webm";
    case "avi":
      return "video/x-msvideo";
    case "ts":
      return "video/mp2t";
    default:
      return "video/mp4";
  }
}

// ── Player state mapping ─────────────────────────────────────
// Maps Cast SDK player states to the app's local player state model.

export function isCastPlaying(status: MediaStatus | null): boolean {
  return status?.playerState === MediaPlayerState.PLAYING;
}

export function isCastBuffering(status: MediaStatus | null): boolean {
  return (
    status?.playerState === MediaPlayerState.BUFFERING ||
    status?.playerState === MediaPlayerState.LOADING
  );
}

export function getCastPosition(status: MediaStatus | null): number {
  return status?.streamPosition ?? 0;
}

export function getCastDuration(status: MediaStatus | null): number {
  return status?.mediaInfo?.streamDuration ?? 0;
}

// ── Convenience transport controls ───────────────────────────

export function castPlay(client: RemoteMediaClient): Promise<void> {
  return client.play();
}

export function castPause(client: RemoteMediaClient): Promise<void> {
  return client.pause();
}

export function castSeek(
  client: RemoteMediaClient,
  position: number,
): Promise<void> {
  return client.seek({ position, resumeState: "play" });
}

export function castSetVolume(
  client: RemoteMediaClient,
  volume: number,
): Promise<void> {
  return client.setStreamVolume(volume);
}

export function castSetMuted(
  client: RemoteMediaClient,
  muted: boolean,
): Promise<void> {
  return client.setStreamMuted(muted);
}

export function castSetPlaybackRate(
  client: RemoteMediaClient,
  rate: number,
): Promise<void> {
  return client.setPlaybackRate(rate);
}

export function castSetSubtitles(
  client: RemoteMediaClient,
  trackIds: number[],
): Promise<void> {
  return client.setActiveTrackIds(trackIds);
}

export function castStop(client: RemoteMediaClient): Promise<void> {
  return client.stop();
}
