import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AppState, BackHandler, Platform, StatusBar } from "react-native";
import type {
  OnPictureInPictureStatusChangedData,
  TextTrack,
} from "react-native-video";
import { usePlaybackControls } from "@/features/player/hooks/usePlaybackControls";
import { usePlaybackResume } from "@/features/player/hooks/usePlaybackResume";
import { usePlaybackSource } from "@/features/player/hooks/usePlaybackSource";
import {
  lockPlayerOrientation,
  restoreSystemOrientation,
} from "@/lib/appOrientation";
import { router } from "@/lib/navigation";
import { closeTopSheet } from "@/lib/sheetBack";
import { setCastingActive, stopLanServing } from "@/services/CastService";
import { StreamService } from "@/services/StreamService";
import type { Movie } from "@/types/movie";
import type { PlaybackState } from "./usePlaybackState";
import type { PlayerCastState } from "./usePlayerCast";
import type { PlayerRoute } from "./usePlayerRoute";

// Time for the window to start turning back to portrait before the player pops.
// Short on purpose: the player fades out while it happens.
const EXIT_ROTATE_MS = 160;

interface PlaybackSessionOptions {
  route: PlayerRoute;
  movie: Movie | undefined;
  state: PlaybackState;
  cast: PlayerCastState;
  setShowControls: (visible: boolean) => void;
  interactControls: () => void;
  setUpNextDismissed: (dismissed: boolean) => void;
  setEmbeddedTracks: (tracks: TextTrack[]) => void;
  /** Called once the video has loaded and playback can start. */
  onPlaybackStarted?: () => void;
}

// The playback engine orchestrator: resolves the source, drives the video
// controls/resume flow, and handles back / PiP / hardware-back. Heavy lifting
// lives in usePlaybackSource and usePlaybackControls; this hook only composes
// them and owns the screen-exit path.
export const usePlaybackSession = (options: PlaybackSessionOptions) => {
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

  usePlaybackSource({ route, state });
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

  const handleBack = useCallback(() => {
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
    // The window turns back to portrait under the player, then the screen fades
    // away on top of a page that is already the right shape.
    restoreWindow();
    setTimeout(() => router.back(), EXIT_ROTATE_MS);
  }, [
    saveProgress,
    isCasting,
    castClient,
    currentTimeRef,
    wasCastingRef,
    mode,
    hash,
    restoreWindow,
  ]);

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
  const [pipRevision, setPipRevision] = useState(0);

  const enterPictureInPicture = useCallback(() => {
    if (Platform.OS !== "android") return;
    videoRef.current?.enterPictureInPicture();
  }, [videoRef]);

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
  useLayoutEffect(() => {
    mountedRef.current = true;
    pipActiveRef.current = false;
    // Remember the screen's portrait lock, then turn the window to landscape.
    // Layout effect starts this at player mount, before the first player
    // frame is painted. Router helpers do not lock orientation.
    lockPlayerOrientation();
    setImmersive(true);

    return () => {
      mountedRef.current = false;
      pipActiveRef.current = false;
      saveProgressRef.current(currentTimeRef.current);
      // Also covers an unmount that did not go through handleBack. Restores
      // the portrait lock the app had before this player, not a free rotation.
      restoreWindow();
      stopLanServing().catch(() => {});
    };
  }, [restoreWindow, setImmersive, currentTimeRef]);

  // The bars and landscape lock come back after the notification shade, a
  // home-button trip or a PiP round trip. Leaving the app puts the task window
  // back to portrait (so recents and other screens are not stuck in landscape)
  // and writes the position now, so a later swipe-away keeps the right place.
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
    handleStopCast,
    enterPictureInPicture,
    handlePiPStatusChanged,
    pipRevision,
  };
};
