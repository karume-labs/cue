import { useEffect, useRef, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";
import {
  CastState,
  useCastDevice,
  useCastState,
  useMediaStatus,
  useRemoteMediaClient,
  useStreamPosition,
} from "react-native-google-cast";
import type { SubtitleTrackOption } from "@/features/player/components/SubtitleSheet";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { decodeParam } from "@/lib/routeParams";
import {
  buildMediaRequest,
  getCastDuration,
  isCastPlaying,
  resolveFileCastURL,
  resolveStreamCastURL,
  setCastingActive,
  stopLanServing,
} from "@/services/CastService";
import { resolveDownloadFileUri } from "@/services/downloads/fileResolver";
import { StreamService } from "@/services/StreamService";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";
import type { PlaybackState } from "./usePlaybackState";

interface PlayerCastOptions {
  movie: Movie | undefined;
  mode?: string;
  magnet?: string;
  hash?: string;
  /** The file of a pack the phone plays, so the TV gets the same one. */
  fileIndex?: number;
  isLocal: boolean;
  downloadId?: string;
  savedCurrentTime: number;
  subtitleTracks: SubtitleTrackOption[];
  state: PlaybackState;
}

// Cast session: tracks the Chromecast connection, keeps the seek bar in sync
// with the receiver, and loads media (LAN-served stream or local file) when a
// session starts.
export const usePlayerCast = (options: PlayerCastOptions) => {
  const {
    movie,
    mode,
    magnet,
    hash,
    fileIndex,
    isLocal,
    downloadId,
    savedCurrentTime,
    subtitleTracks,
    state,
  } = options;
  const {
    videoRef,
    currentTimeRef,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    setPlayableDuration,
    setPlaybackError,
  } = state;

  const playbackRate = useAppStore((store) => store.settings.playbackRate);

  const castState = useCastState();
  const castDevice = useCastDevice();
  const castClient = useRemoteMediaClient();
  const castMediaStatus = useMediaStatus();
  const castStreamPosition = useStreamPosition(1000);
  const [isCasting, setIsCasting] = useState(false);
  const [castVolume, setCastVolume] = useState(1);
  const [castMuted, setCastMuted] = useState(false);
  const castLoadingRef = useRef(false);
  const wasCastingRef = useRef(false);

  // Sync cast connection state to local flag
  useEffect(() => {
    const connected = castState === CastState.CONNECTED;
    setIsCasting(connected);
    setCastingActive(connected);

    if (!connected) {
      castLoadingRef.current = false;

      // If we were casting and the connection dropped unexpectedly
      // (not via handleStopCast / handleBack), auto-resume on phone.
      if (wasCastingRef.current) {
        wasCastingRef.current = false;
        const position = currentTimeRef.current;
        // The TV is gone: the phone is the display again, so the server and the
        // torrent have no reason to stay up.
        stopLanServing().catch(() => {});
        if (mode === "stream" && hash) {
          StreamService.stopStreaming(hash).catch(() => {});
        }
        setIsPlaying(true);
        if (videoRef.current && position > 0) {
          videoRef.current.seek(position);
        }
      }
    } else {
      wasCastingRef.current = true;
    }
  }, [castState, setIsPlaying, mode, hash, currentTimeRef, videoRef]);

  // A phone-side card marks the process as in use, so Android does not kill it
  // (and the video feed) while the app is behind another screen or app.
  useEffect(() => {
    if (!isCasting) return;
    const start = async () => {
      // Android 13 and later hide the card until the user allows
      // notifications. The grant belongs to onboarding, so only check it here:
      // no permission dialog opens while the user is casting.
      if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
        await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        ).catch(() => false);
      }
      await TorrentDaemon.startCastNotification(
        movie?.title ?? "Cue",
        castDevice?.friendlyName ?? "TV",
      ).catch(() => {});
    };
    void start();
    return () => {
      TorrentDaemon.stopCastNotification().catch(() => {});
    };
  }, [isCasting, movie?.title, castDevice?.friendlyName]);

  // Sync cast position to player seek bar
  useEffect(() => {
    if (!isCasting || castStreamPosition == null) return;
    setCurrentTime(castStreamPosition);
    currentTimeRef.current = castStreamPosition;
    setDuration(getCastDuration(castMediaStatus));
    setPlayableDuration(getCastDuration(castMediaStatus));
    setIsPlaying(isCastPlaying(castMediaStatus));
    // Sync volume from receiver
    if (castMediaStatus?.volume != null) {
      setCastVolume(castMediaStatus.volume);
    }
  }, [
    isCasting,
    castStreamPosition,
    castMediaStatus,
    currentTimeRef,
    setCurrentTime,
    setDuration,
    setIsPlaying,
    setPlayableDuration,
  ]);

  // When a cast session starts, resolve the LAN URL and load the media on the
  // Chromecast. For streaming, this creates a new stream via the daemon. For
  // downloads, it serves the local file over LAN.
  useEffect(() => {
    if (!isCasting || !castClient || !movie || castLoadingRef.current) return;
    castLoadingRef.current = true;

    let cancelled = false;

    const loadCastMedia = async () => {
      try {
        let url: string;
        let contentType: string | undefined;

        if (mode === "stream" && magnet && hash) {
          const source = await resolveStreamCastURL(
            decodeParam(magnet) ?? magnet,
            hash,
            fileIndex,
          );
          url = source.url;
          contentType = source.contentType;
        } else if (isLocal && downloadId) {
          const download = useAppStore.getState().downloads[downloadId];
          if (!download?.localVideoPath) {
            castLoadingRef.current = false;
            setPlaybackError({
              title: "Cast unavailable",
              message: "Could not locate the downloaded file for casting.",
            });
            return;
          }
          const fileUri = await resolveDownloadFileUri(download);
          if (!fileUri) {
            castLoadingRef.current = false;
            setPlaybackError({
              title: "Cast unavailable",
              message: "Could not access the downloaded file.",
            });
            return;
          }
          const source = resolveFileCastURL(fileUri.replace("file://", ""));
          url = source.url;
          contentType = source.contentType;
        } else {
          return;
        }

        if (cancelled) return;

        // Stop local video playback - the TV is now the display
        setIsPlaying(false);

        const subtitleTrackOptions = subtitleTracks.filter(
          (t) => t.id !== "off",
        );

        const request = buildMediaRequest({
          movie,
          url,
          contentType,
          subtitleTracks: subtitleTrackOptions,
          startTime: savedCurrentTime,
        });

        await castClient.loadMedia(request);

        // Apply persisted playback rate
        if (playbackRate !== 1) {
          await castClient.setPlaybackRate(playbackRate);
        }
      } catch (error) {
        console.error("Failed to load cast media:", error);
        // A failed load must be retryable: a second tap on the cast button
        // would otherwise do nothing for the rest of the session.
        castLoadingRef.current = false;
        if (!cancelled) {
          setPlaybackError({
            title: "Cast failed",
            message:
              error instanceof Error
                ? error.message
                : "Could not start casting. Try again.",
          });
        }
      }
    };

    loadCastMedia();

    return () => {
      cancelled = true;
    };
  }, [
    isCasting,
    castClient,
    movie,
    mode,
    magnet,
    hash,
    fileIndex,
    isLocal,
    downloadId,
    savedCurrentTime,
    playbackRate,
    subtitleTracks, // Stop local video playback - the TV is now the display
    setIsPlaying,
    setPlaybackError,
  ]);

  return {
    isCasting,
    castDevice,
    castClient,
    castStreamPosition,
    castVolume,
    setCastVolume,
    castMuted,
    setCastMuted,
    wasCastingRef,
  };
};

export type PlayerCastState = ReturnType<typeof usePlayerCast>;
