import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import {
  CastState,
  useCastDevice,
  useCastState,
  useMediaStatus,
  useRemoteMediaClient,
  useStreamPosition,
} from "react-native-google-cast";
import type { PlayerCastOptions } from "@/features/player/hooks/player-cast-options";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { setCastingActive, stopLanServing } from "@/services/cast-service";
import { StreamService } from "@/services/stream-service";
import TorrentDaemon from "~/modules/torrent-daemon";

export const usePlayerCastPart = (options: PlayerCastOptions) => {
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
      // Android 13 and later hide the card until the user allows
      // notifications. The grant belongs to onboarding, so only check it here:
      // no permission dialog opens while the user is casting.
      await Notifications.getPermissionsAsync().catch(() => null);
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
  return {
    movie,
    mode,
    magnet,
    hash,
    fileIndex,
    isLocal,
    downloadId,
    savedCurrentTime,
    subtitleTracks,
    currentTimeRef,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    setPlayableDuration,
    setPlaybackError,
    playbackRate,
    castDevice,
    castClient,
    castMediaStatus,
    castStreamPosition,
    isCasting,
    castVolume,
    setCastVolume,
    castMuted,
    setCastMuted,
    castLoadingRef,
    wasCastingRef,
  };
};
