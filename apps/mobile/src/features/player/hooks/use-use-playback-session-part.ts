import { useCallback, useRef } from "react";
import { StatusBar } from "react-native";
import type { PlaybackSessionOptions } from "@/features/player/hooks/playback-session-values";
import { usePlaybackControls } from "@/features/player/hooks/use-playback-controls";
import { usePlaybackResume } from "@/features/player/hooks/use-playback-resume";
import { usePlaybackSource } from "@/features/player/hooks/use-playback-source";
import { restoreSystemOrientation } from "@/lib/app-orientation";

export const usePlaybackSessionPart = (options: PlaybackSessionOptions) => {
  const {
    route,
    movie,
    state,
    cast,
    setShowControls,
    interactControls,
    setUpNextDismissed,
    setEmbeddedTracks,
    onPlaybackStarted,
  } = options;

  const { isCasting, castClient, castStreamPosition, wasCastingRef } = cast;
  const { videoRef, currentTimeRef, setIsPlaying } = state;
  const { mode, hash } = route;

  usePlaybackSource({ route, state, movie });
  const { saveProgress } = usePlaybackResume({ movie, state, route });
  const {
    handleProgress,
    handleLoad,
    handleBuffer,
    handleError,
    handleEnd,
    handleReplay,
    handlePlayPause,
    cycleRate,
  } = usePlaybackControls({
    state,
    route,
    cast,
    saveProgress,
    setShowControls,
    interactControls,
    setUpNextDismissed,
    setEmbeddedTracks,
    onPlaybackStarted,
  });

  // Turns immersive mode on or off. Kept separate from the orientation work so
  // the background listener can re-apply the bars without touching the lock.
  const setImmersive = useCallback((enabled: boolean) => {
    StatusBar.setHidden(enabled);
    try {
      const SettingsPermission =
        require("~/modules/settings-permission").default;
      SettingsPermission.setImmersive?.(enabled);
    } catch {
      // Older native build without the helper: the status bar still changes.
    }
  }, []);

  // Puts the window back to the app's normal portrait layout with the system
  // bars on. The player calls this before it pops, so the screen underneath is
  // laid out once, in portrait, instead of appearing in landscape and then
  // rotating and re-laying out (that re-layout was the jitter on exit).
  const restoreWindow = useCallback(() => {
    setImmersive(false);
    restoreSystemOrientation();
  }, [setImmersive]);

  // A second tap during the short exit delay must not pop twice.
  const exitingRef = useRef(false);
  // True only while this player screen is mounted and not leaving.
  const mountedRef = useRef(true);
  // Set while the Android PiP window is up: the player stays alive, but the
  // app window uses the normal portrait layout until PiP returns.
  const pipActiveRef = useRef(false);

  // Leaves the player with the full exit cleanup. With a target, the player is
  // replaced by that screen (the reels view); without one, it pops back.
  return {
    setShowControls,
    interactControls,
    isCasting,
    castClient,
    castStreamPosition,
    wasCastingRef,
    videoRef,
    currentTimeRef,
    setIsPlaying,
    mode,
    hash,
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
  };
};
