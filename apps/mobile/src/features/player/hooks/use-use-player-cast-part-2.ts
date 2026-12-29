import { useEffect } from "react";
import type { PlayerCastOptions } from "@/features/player/hooks/player-cast-options";
import { usePlayerCastPart } from "@/features/player/hooks/use-use-player-cast-part";
import { getCastDuration, isCastPlaying } from "@/services/cast-service";

export const usePlayerCastPart2 = (options: PlayerCastOptions) => {
  const usePlayerCastPartResult = usePlayerCastPart(options);
  const { movie, mode, magnet } = usePlayerCastPartResult;
  const { hash, fileIndex, isLocal } = usePlayerCastPartResult;
  const { downloadId, savedCurrentTime, subtitleTracks } =
    usePlayerCastPartResult;
  const { currentTimeRef, setIsPlaying, setCurrentTime } =
    usePlayerCastPartResult;
  const { setDuration, setPlayableDuration, setPlaybackError } =
    usePlayerCastPartResult;
  const { playbackRate, castDevice, castClient } = usePlayerCastPartResult;
  const { castMediaStatus, castStreamPosition, isCasting } =
    usePlayerCastPartResult;
  const { castVolume, setCastVolume, castMuted } = usePlayerCastPartResult;
  const { setCastMuted, castLoadingRef, wasCastingRef } =
    usePlayerCastPartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
    setIsPlaying,
    setPlaybackError,
    playbackRate,
    castDevice,
    castClient,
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
