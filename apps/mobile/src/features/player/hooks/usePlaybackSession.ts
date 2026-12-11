import { router } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Platform, StatusBar } from "react-native";
import type {
  OnPictureInPictureStatusChangedData,
  TextTrack,
} from "react-native-video";
import { usePlaybackControls } from "@/features/player/hooks/usePlaybackControls";
import { usePlaybackResume } from "@/features/player/hooks/usePlaybackResume";
import { usePlaybackSource } from "@/features/player/hooks/usePlaybackSource";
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
  });

  // Puts the window back to the app's normal portrait layout with the system
  // bars on. The player calls this before it pops, so the screen underneath is
  // laid out once, in portrait, instead of appearing in landscape and then
  // rotating and re-laying out (that re-layout was the jitter on exit).
  const restoreWindow = useCallback(() => {
    try {
      const SettingsPermission =
        require("~/modules/settings-permission").default;
      SettingsPermission.setImmersive?.(false);
    } catch {
      // Older native build without the helper: the status bar still returns.
    }
    StatusBar.setHidden(false);
    ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP,
    ).catch(() => {});
  }, []);

  // A second tap during the short exit delay must not pop twice.
  const exitingRef = useRef(false);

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
      console.info(`[pip] active=${data.isActive}`);
      if (data.isActive) {
        setShowControls(false);
        return;
      }
      // Back from PiP: keep playing and show the controls. Stopping the stream
      // here forced a full restart of the episode, which is what D3 forbids.
      console.info("[pip] returned, keep playing");
      setIsPlaying(true);
      setShowControls(true);
      setPipRevision((value) => value + 1);
    },
    [setIsPlaying, setShowControls],
  );

  // Lock to landscape, hide the status and navigation bars (immersive) and
  // stop the LAN server on leave. The bars come back after the notification
  // shade or a PiP round trip, so immersive mode is re-applied every time the
  // app returns to the foreground.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    const SettingsPermission = require("~/modules/settings-permission").default;

    const applyImmersive = () => {
      StatusBar.setHidden(true);
      try {
        SettingsPermission.setImmersive?.(true);
      } catch {
        // Older native build without the helper: status bar still hides.
      }
    };

    console.info("[bars] immersive on mount");
    applyImmersive();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        console.info("[bars] app active, immersive re-applied");
        applyImmersive();
        return;
      }
      // Leaving the app writes the position now. A later swipe-away or a kill
      // then keeps the right place in Continue Watching.
      saveProgress(currentTimeRef.current);
    });

    return () => {
      subscription.remove();
      saveProgress(currentTimeRef.current);
      // Also covers an unmount that did not go through handleBack. Portrait, not
      // "follow the sensor": a second rotation after the player closes is what
      // made the page jump.
      restoreWindow();
      stopLanServing().catch(() => {});
    };
  }, [restoreWindow, saveProgress, currentTimeRef]);

  const handleBackRef = useRef(handleBack);
  handleBackRef.current = handleBack;

  const handleHardwareBackRef = useRef<() => boolean>(() => false);
  handleHardwareBackRef.current = () => {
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
