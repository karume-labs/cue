import { useCallback } from "react";
import type { PlaybackControlsOptions } from "@/features/player/hooks/playback-controls-options";
import { PLAYBACK_RATES } from "@/features/player/hooks/use-playback-state";
import { usePlaybackControlsPart } from "@/features/player/hooks/use-use-playback-controls-part";
import {
  castPause,
  castPlay,
  castSetPlaybackRate,
} from "@/services/cast-service";

export type { PlaybackControlsOptions } from "@/features/player/hooks/playback-controls-options";

// Video event handlers + play/pause/replay/rate logic. Progress is persisted
// via the saveProgress writer provided by usePlaybackResume; resume positioning
// itself lives there too. State lives in PlaybackState.
export const usePlaybackControls = (props: PlaybackControlsOptions) => {
  const { interactControls, setUpNextDismissed } = props;
  const usePlaybackControlsPartResult = usePlaybackControlsPart(props);
  const { videoRef, setCurrentTime, setEnded } = usePlaybackControlsPartResult;
  const { setIsPlaying, isPlaying, ended } = usePlaybackControlsPartResult;
  const { setRate, isCasting, castClient } = usePlaybackControlsPartResult;
  const { updateSettings, handleProgress, handleLoad } =
    usePlaybackControlsPartResult;
  const { handleBuffer, handleError, handleEnd } =
    usePlaybackControlsPartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handleReplay = useCallback(() => {
    setEnded(false);
    setIsPlaying(true);
    setCurrentTime(0);
    setUpNextDismissed(false);
    videoRef.current?.seek(0);
    interactControls();
  }, [
    interactControls,
    setCurrentTime,
    setEnded,
    setIsPlaying,
    setUpNextDismissed,
  ]);

  const handlePlayPause = useCallback(() => {
    if (ended) {
      handleReplay();
      return;
    }
    if (isCasting && castClient) {
      if (isPlaying) {
        castPause(castClient);
      } else {
        castPlay(castClient);
      }
      setIsPlaying((prev) => !prev);
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [ended, handleReplay, isCasting, castClient, isPlaying, setIsPlaying]);

  const cycleRate = useCallback(() => {
    setRate((prev) => {
      const index = PLAYBACK_RATES.indexOf(prev);
      const next = PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
      updateSettings({ playbackRate: next });
      if (isCasting && castClient) {
        castSetPlaybackRate(castClient, next);
      }
      return next;
    });
  }, [updateSettings, isCasting, castClient, setRate]);
  return {
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
    handleReplay,
    handlePlayPause,
    cycleRate,
  };
};
