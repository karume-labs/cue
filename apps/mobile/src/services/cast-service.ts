import type { MediaStatus, RemoteMediaClient } from "react-native-google-cast";
import {
  CastSource,
  contentTypeForName,
  forDevice,
} from "@/services/cast-service-helpers";
import { streamFileName } from "@/services/cast-service-helpers-2";
import { getDownloadsStoragePath } from "@/services/storage-location";
import TorrentDaemon from "~/modules/torrent-daemon";

export {
  buildMediaRequest,
  CastMediaOptions,
  resolveFileCastURL,
} from "@/services/cast-service-helpers";
export {
  castSeek,
  castSetMuted,
  castSetPlaybackRate,
  castSetSubtitles,
  castSetVolume,
  isCastBuffering,
} from "@/services/cast-service-helpers-2";
export {
  CastConnectionState,
  CastDeviceInfo,
  isCastPlaying,
} from "@/services/cast-service-helpers-3";
export { CastSource, contentTypeForName };

// ── Cast state types ─────────────────────────────────────────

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

const ensureLanServing = async (): Promise<void> => {
  if (lanServing) return;
  const storagePath = getDownloadsStoragePath();
  try {
    await TorrentDaemon.startLanServing(storagePath);
    lanServing = true;
  } catch (error) {
    console.warn("[cast] LAN server failed", error);
    throw error;
  }
};

export const stopLanServing = async (): Promise<void> => {
  if (!lanServing) return;
  // A cast session keeps the server up: the caller here is a screen that goes
  // away, not the end of the cast. The session end stops it.
  if (castingActive) return;
  await TorrentDaemon.stopLanServing();
  lanServing = false;
};

/**
 * Resolves a LAN-reachable source for a streaming torrent.
 * Starts the LAN server if needed and returns the full URL with auth token.
 */
export const resolveStreamCastURL = async (
  magnet: string,
  hash: string,
  fileIndex?: number,
): Promise<CastSource> => {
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
  return { url, contentType: contentTypeForName(fileName), fileName };
};

// ── Media loading ────────────────────────────────────────────

// ── Player state mapping ─────────────────────────────────────
// Maps Cast SDK player states to the app's local player state model.

export const getCastPosition = (status: MediaStatus | null): number => {
  return status?.streamPosition ?? 0;
};

export const getCastDuration = (status: MediaStatus | null): number => {
  return status?.mediaInfo?.streamDuration ?? 0;
};

// ── Convenience transport controls ───────────────────────────

export const castPlay = (client: RemoteMediaClient): Promise<void> => {
  return client.play();
};

export const castPause = (client: RemoteMediaClient): Promise<void> => {
  return client.pause();
};

export const castStop = (client: RemoteMediaClient): Promise<void> => {
  return client.stop();
};
