import { useEffect, useRef } from "react";
import type { PlayerGestureHudHandle } from "@/features/player/components/PlayerGestureHud";
import { useControlsVisibility } from "@/features/player/hooks/use-controls-visibility";
import { useOrientationGate } from "@/features/player/hooks/use-orientation-gate";
import { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import { usePlayerBoostSession } from "@/features/player/hooks/use-player-boost-session";
import { usePlayerMedia } from "@/features/player/hooks/use-player-media";
import { usePlayerRoute } from "@/features/player/hooks/use-player-route";
import { useStartupStallNotice } from "@/features/player/hooks/use-startup-stall-notice";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { useTimedNotice } from "@/lib/hooks/use-timed-notice";
import { useThemeColors } from "@/lib/use-theme-colors";

export const usePlayerCore = () => {
  const route = usePlayerRoute();
  usePlayerBoostSession();
  const { orientationReady, setOrientationReady } = useOrientationGate();
  const colors = useThemeColors();
  const media = usePlayerMedia({
    mediaType: route.mediaType,
    tmdbId: route.tmdbId,
    isLocal: route.isLocal,
    isDirect: route.isDirect,
    mediaId: route.mediaId,
    downloadId: route.downloadId,
    activeSeason: route.activeSeason,
  });
  const state = usePlaybackState(route.savedCurrentTime, route.forceResume);
  const controls = useControlsVisibility();
  // The level HUD keeps its state in a small child view, so a swipe redraws
  // only the bar and never this whole screen.
  const hudRef = useRef<PlayerGestureHudHandle>(null);
  // A short line under the controls: a moment that saved, the picture mode a
  // pinch just set. A line, not a system screen or a dialog.
  const playerNote = useTimedNotice(5200);
  // Fit/fill is a global player setting: the last choice is saved and used by
  // every video from then on.
  const playerFit = useAppStore((st) => st.settings.playerFit ?? "fit");
  const updateSettings = useAppStore((st) => st.updateSettings);
  // D2: one key per stream. A new key makes a new player, so the next file in
  // a pack never reuses the old, ended instance.
  const videoKey = `${route.hash ?? route.mode ?? "src"}:${route.activeFileIndex ?? "auto"}:${state.videoSource ?? ""}`;
  const { setIsMediaReady } = state;
  // Every new stream starts locked: controls and gestures return after load.
  // biome-ignore lint/correctness/useExhaustiveDependencies: videoKey resets readiness for each new stream.
  useEffect(() => {
    setIsMediaReady(false);
  }, [setIsMediaReady, videoKey]);
  useStartupStallNotice({
    state,
    videoKey,
    mode: route.mode,
    hash: route.hash,
  });

  return {
    route,
    orientationReady,
    setOrientationReady,
    colors,
    media,
    state,
    controls,
    hudRef,
    playerNote,
    playerFit,
    updateSettings,
    videoKey,
  };
};
