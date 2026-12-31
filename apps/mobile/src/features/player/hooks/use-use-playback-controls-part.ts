import { useCallback } from "react";
import type {
  OnBufferData,
  OnLoadData,
  OnProgressData,
  OnVideoErrorData,
} from "react-native-video";
import type { PlaybackControlsOptions } from "@/features/player/hooks/playback-controls-options";
import { useAppStore } from "@/features/shared/store/use-app-store";

export const usePlaybackControlsPart = (props: PlaybackControlsOptions) => {
  const {
    state,
    route,
    cast,
    saveProgress,
    setShowControls,
    interactControls,
    setEmbeddedTracks,
    onPlaybackStarted,
  } = props;
  const {
    videoRef,
    currentTimeRef,
    lastSavedTime,
    setCurrentTime,
    setIsMediaReady,
    setPlayableDuration,
    setDuration,
    setPlaybackError,
    setResumeMode,
    setEnded,
    setIsPlaying,
    isPlaying,
    ended,
    setIsBuffering,
    setRate,
  } = state;

  const { queueItems, queueIndex, setQueueIndex } = route;
  const { isCasting, castClient } = cast;
  const updateSettings = useAppStore((store) => store.updateSettings);

  const handleProgress = (data: OnProgressData) => {
    currentTimeRef.current = data.currentTime;
    setCurrentTime(data.currentTime);
    setPlayableDuration(data.playableDuration);
    if (Math.abs(data.currentTime - lastSavedTime.current) >= 10) {
      saveProgress(data.currentTime);
    }
  };

  const handleLoad = (data: OnLoadData) => {
    setDuration(data.duration);
    setEmbeddedTracks(data.textTracks ?? []);
    if (data.videoTracks.length === 0) {
      setPlaybackError({
        title: "No video track found",
        message:
          "The video track could not be decoded. Try a different torrent or quality.",
        sourceFailure: true,
      });
      return;
    }
    setIsMediaReady(true);
    onPlaybackStarted?.();
  };

  const handleBuffer = (data: OnBufferData) => {
    setIsBuffering(data.isBuffering);
  };

  const handleError = (data: OnVideoErrorData) => {
    console.error("Video error:", data.error);
    const errorCode = data.error.errorCode;
    const isCodecIssue =
      errorCode === "24003" || errorCode === "2002" || errorCode === "2003";
    setPlaybackError({
      title: isCodecIssue ? "Codec not supported" : "Playback error",
      message: isCodecIssue
        ? "This video's codec isn't supported by your device. Try a different quality or encode."
        : `Could not play this video. (Error ${errorCode})`,
      sourceFailure: true,
    });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: currentTimeRef is stable; reading `.current` here is intentional.
  const handleEnd = useCallback(() => {
    saveProgress(currentTimeRef.current);
    if (queueItems.length > 1 && queueIndex < queueItems.length - 1) {
      const nextIndex = queueIndex + 1;
      setIsMediaReady(false);
      setQueueIndex(nextIndex);
      setResumeMode("resume");
      setEnded(false);
      setIsPlaying(true);
      setCurrentTime(0);
      currentTimeRef.current = 0;
      // The queue moves on by itself: show the chrome and let it time out,
      // instead of leaving it up over the next item until a tap clears it.
      interactControls();
      return;
    }
    setIsPlaying(false);
    setEnded(true);
    setShowControls(true);
  }, [
    saveProgress,
    queueItems.length,
    queueIndex,
    setCurrentTime,
    setEnded,
    setIsMediaReady,
    setIsPlaying,
    setQueueIndex,
    setResumeMode,
    setShowControls,
    interactControls,
  ]);

  return {
    videoRef,
    setCurrentTime,
    setEnded,
    setIsPlaying,
    isPlaying,
    ended,
    setRate,
    isCasting,
    castClient,
    updateSettings,
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
  };
};
