import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import type { OnPictureInPictureStatusChangedData } from "react-native-video";
import type { PlaybackSessionOptions } from "@/features/player/hooks/playback-session-values";
import { usePlaybackSessionPart2 } from "@/features/player/hooks/use-use-playback-session-part-2";
import {
  restorePlayerSystemLevels,
  savePlayerSystemLevels,
} from "@/features/player/lib/player-system-levels";
import {
  lockPlayerOrientation,
  restoreSystemOrientation,
} from "@/lib/app-orientation";
import { stopLanServing } from "@/services/cast-service";

export const usePlaybackSessionPart3 = (options: PlaybackSessionOptions) => {
  const usePlaybackSessionPart2Result = usePlaybackSessionPart2(options);
  const { setShowControls, interactControls, videoRef } =
    usePlaybackSessionPart2Result;
  const { currentTimeRef, setIsPlaying, saveProgress } =
    usePlaybackSessionPart2Result;
  const { handleProgress, handleLoad, handleBuffer } =
    usePlaybackSessionPart2Result;
  const { handleError, handleEnd, handleReplay } =
    usePlaybackSessionPart2Result;
  const { handlePlayPause, cycleRate, setImmersive } =
    usePlaybackSessionPart2Result;
  const { restoreWindow, exitingRef, mountedRef } =
    usePlaybackSessionPart2Result;
  const { pipActiveRef, leavePlayer, handleBack } =
    usePlaybackSessionPart2Result;
  const { handleStopCast } = usePlaybackSessionPart2Result;
  const [pipRevision, setPipRevision] = useState(0);

  const enterPictureInPicture = useCallback(() => {
    if (Platform.OS !== "android") return;
    videoRef.current?.enterPictureInPicture();
  }, [videoRef]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const handlePiPStatusChanged = useCallback(
    (data: OnPictureInPictureStatusChangedData) => {
      if (data.isActive) {
        pipActiveRef.current = true;
        // PiP floats over other apps: the window underneath goes back to its
        // normal portrait layout while the video keeps playing.
        restoreSystemOrientation();
        setShowControls(false);
        return;
      }
      pipActiveRef.current = false;
      if (mountedRef.current && !exitingRef.current) {
        if (AppState.currentState === "active") lockPlayerOrientation();
      }
      // Back from PiP: keep playing and show the controls. Stopping the stream
      // here forced a full restart of the episode, which is what D3 forbids.
      setIsPlaying(true);
      interactControls();
      setPipRevision((value) => value + 1);
    },
    [setIsPlaying, setShowControls, interactControls],
  );

  // The latest save writer, read from the cleanup and the AppState listener so
  // those effects do not need to re-run when playback history settings change.
  const saveProgressRef = useRef(saveProgress);
  saveProgressRef.current = saveProgress;

  // Lock to landscape, hide the system bars, and restore portrait plus the bars
  // on leave. This effect is mount-only on purpose: when it shared deps with
  // saveProgress, a history write could run the cleanup (portrait) and then run
  // the body again (landscape), which left the app locked in landscape after
  // some exits.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  useLayoutEffect(() => {
    mountedRef.current = true;
    pipActiveRef.current = false;
    // Remember the screen's portrait lock, then turn the window to landscape.
    // Layout effect starts this at player mount, before the first player
    // frame is painted. Router helpers do not lock orientation.
    lockPlayerOrientation();
    setImmersive(true);
    // Remember the phone's brightness and volume, so both go back to what
    // they were when the player closes.
    savePlayerSystemLevels();

    return () => {
      mountedRef.current = false;
      pipActiveRef.current = false;
      saveProgressRef.current(currentTimeRef.current);
      // Also covers an unmount that did not go through handleBack. Restores
      // the portrait lock the app had before this player, not a free rotation.
      restoreWindow();
      restorePlayerSystemLevels();
      stopLanServing().catch(() => {});
    };
  }, [restoreWindow, setImmersive, currentTimeRef]);

  // The bars and landscape lock come back after the notification shade, a
  // home-button trip or a PiP round trip. Leaving the app puts the task window
  // back to portrait (so recents and other screens are not stuck in landscape)
  // and writes the position now, so a later swipe-away keeps the right place.
  return {
    currentTimeRef,
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
    handleReplay,
    handlePlayPause,
    cycleRate,
    setImmersive,
    exitingRef,
    mountedRef,
    pipActiveRef,
    leavePlayer,
    handleBack,
    handleStopCast,
    pipRevision,
    enterPictureInPicture,
    handlePiPStatusChanged,
    saveProgressRef,
  };
};
