import { useEffect, useRef } from "react";
import { AppState, BackHandler } from "react-native";
import type { PlaybackSessionOptions } from "@/features/player/hooks/playback-session-values";
import { usePlaybackSessionPart3 } from "@/features/player/hooks/use-use-playback-session-part-3";
import {
  lockPlayerOrientation,
  restoreSystemOrientation,
} from "@/lib/app-orientation";
import { closeTopSheet } from "@/lib/sheet-back";

export { EXIT_ROTATE_MS } from "@/features/player/hooks/playback-session-values";
export type { PlaybackSessionOptions };

// The playback engine orchestrator: resolves the source, drives the video
// controls/resume flow, and handles back / PiP / hardware-back. Heavy lifting
// lives in usePlaybackSource and usePlaybackControls; this hook only composes
// them and owns the screen-exit path.
export const usePlaybackSession = (options: PlaybackSessionOptions) => {
  const usePlaybackSessionPart3Result = usePlaybackSessionPart3(options);
  const { currentTimeRef, handleProgress, handleLoad } =
    usePlaybackSessionPart3Result;
  const { handleBuffer, handleError, handleEnd } =
    usePlaybackSessionPart3Result;
  const { handleReplay, handlePlayPause, cycleRate } =
    usePlaybackSessionPart3Result;
  const { setImmersive, exitingRef, mountedRef } =
    usePlaybackSessionPart3Result;
  const { pipActiveRef, leavePlayer, handleBack } =
    usePlaybackSessionPart3Result;
  const { handleStopCast, pipRevision, enterPictureInPicture } =
    usePlaybackSessionPart3Result;
  const { handlePiPStatusChanged, saveProgressRef } =
    usePlaybackSessionPart3Result;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setImmersive(true);
        if (
          mountedRef.current &&
          !exitingRef.current &&
          !pipActiveRef.current
        ) {
          lockPlayerOrientation();
        }
        return;
      }
      saveProgressRef.current(currentTimeRef.current);
      if (mountedRef.current && !exitingRef.current) {
        restoreSystemOrientation();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [setImmersive, currentTimeRef]);

  const handleBackRef = useRef(handleBack);
  handleBackRef.current = handleBack;

  const handleHardwareBackRef = useRef<() => boolean>(() => false);
  handleHardwareBackRef.current = () => {
    // A sheet over the player closes first; only the next back leaves it.
    if (closeTopSheet()) return true;
    handleBackRef.current();
    return true;
  };

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        handleHardwareBackRef.current();
        return true;
      },
    );

    return () => {
      backHandler.remove();
    };
  }, []);
  return {
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
    handleReplay,
    handlePlayPause,
    cycleRate,
    handleBack,
    leavePlayer,
    handleStopCast,
    enterPictureInPicture,
    handlePiPStatusChanged,
    pipRevision,
  };
};
