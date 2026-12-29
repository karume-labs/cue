import { useCallback } from "react";
import {
  EXIT_ROTATE_MS,
  type PlaybackSessionOptions,
} from "@/features/player/hooks/playback-session-values";
import { usePlaybackSessionPart } from "@/features/player/hooks/use-use-playback-session-part";
import { restorePlayerSystemLevels } from "@/features/player/lib/player-system-levels";
import { releaseNavigationLock, router } from "@/lib/navigation";
import { setCastingActive, stopLanServing } from "@/services/cast-service";
import { StreamService } from "@/services/stream-service";

export const usePlaybackSessionPart2 = (options: PlaybackSessionOptions) => {
  const usePlaybackSessionPartResult = usePlaybackSessionPart(options);
  const { setShowControls, interactControls, isCasting } =
    usePlaybackSessionPartResult;
  const { castClient, castStreamPosition, wasCastingRef } =
    usePlaybackSessionPartResult;
  const { videoRef, currentTimeRef, setIsPlaying } =
    usePlaybackSessionPartResult;
  const { mode, hash, saveProgress } = usePlaybackSessionPartResult;
  const { handleProgress, handleLoad, handleBuffer } =
    usePlaybackSessionPartResult;
  const { handleError, handleEnd, handleReplay } = usePlaybackSessionPartResult;
  const { handlePlayPause, cycleRate, setImmersive } =
    usePlaybackSessionPartResult;
  const { restoreWindow, exitingRef, mountedRef } =
    usePlaybackSessionPartResult;
  const { pipActiveRef } = usePlaybackSessionPartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const leavePlayer = useCallback(
    (target?: Parameters<typeof router.replace>[0]) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      wasCastingRef.current = false;
      saveProgress(currentTimeRef.current);
      if (isCasting && castClient) {
        castClient.stop().catch(() => {});
      }
      stopLanServing().catch(() => {});
      // Streamed data is transient: tear the torrent down and delete its files
      // the moment the player closes instead of waiting for the screen unmount
      // or the background cleanup, so nothing is left on disk. While a TV plays
      // from this phone, it is the cast session that ends the stream, not this
      // screen going away.
      if (mode === "stream" && hash && !isCasting) {
        StreamService.stopStreaming(hash).catch(() => {});
      }
      // Give the phone its own brightness and volume back before the page
      // underneath shows, then turn the window back to portrait under the
      // player so the screen fades away on a page that is already the right
      // shape.
      restorePlayerSystemLevels();
      restoreWindow();
      setTimeout(() => {
        // A hardware back can arrive before the modal push has finished.
        releaseNavigationLock();
        if (target) router.replace(target);
        else router.back();
      }, EXIT_ROTATE_MS);
    },
    [
      saveProgress,
      isCasting,
      castClient,
      currentTimeRef,
      wasCastingRef,
      mode,
      hash,
      restoreWindow,
    ],
  );

  const handleBack = useCallback(() => leavePlayer(), [leavePlayer]);

  const handleStopCast = useCallback(async () => {
    wasCastingRef.current = false;
    // The phone takes the picture back: nothing is reading the LAN server any
    // more, so it and the torrent may stop.
    setCastingActive(false);
    const position = castStreamPosition ?? currentTimeRef.current;
    if (castClient) {
      saveProgress(position);
      await castClient.stop().catch(() => {});
    }
    await stopLanServing().catch(() => {});
    if (mode === "stream" && hash) {
      StreamService.stopStreaming(hash).catch(() => {});
    }
    // Resume local playback from the current position
    setIsPlaying(true);
    if (videoRef.current && position > 0) {
      videoRef.current.seek(position);
    }
  }, [
    castClient,
    castStreamPosition,
    saveProgress,
    setIsPlaying,
    videoRef,
    wasCastingRef,
    currentTimeRef,
    mode,
    hash,
  ]);

  // Bumped every time the app comes back from Picture-in-Picture. The video
  // surface can come back blank (the system destroys and recreates it), so the
  // player uses this to force one redraw instead of showing a gray page.
  return {
    setShowControls,
    interactControls,
    videoRef,
    currentTimeRef,
    setIsPlaying,
    saveProgress,
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
    handleReplay,
    handlePlayPause,
    cycleRate,
    setImmersive,
    restoreWindow,
    exitingRef,
    mountedRef,
    pipActiveRef,
    leavePlayer,
    handleBack,
    handleStopCast,
  };
};
