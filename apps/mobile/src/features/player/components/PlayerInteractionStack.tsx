import type { Animated } from "react-native";
import { PlayerCastDeviceSheet } from "@/features/player/components/PlayerCastDeviceSheet";
import { PlayerCastLayer } from "@/features/player/components/PlayerCastLayer";
import { PlayerControlsLayer } from "@/features/player/components/PlayerControlsLayer";
import { PlayerGestureHud } from "@/features/player/components/PlayerGestureHud";
import { PlayerGestureLayer } from "@/features/player/components/PlayerGestureLayer";
import { PlayerLoadGate } from "@/features/player/components/PlayerLoadGate";
import { PlayerStatusNote } from "@/features/player/components/PlayerStatusNote";
import { PlayerStatusOverlays } from "@/features/player/components/PlayerStatusOverlays";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import type { usePlayerMoments } from "@/features/player/hooks/use-player-moments";
import type { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";
import { toast } from "@/features/shared/store/toast-store";

interface PlayerInteractionStackProps {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
  presentation: ReturnType<typeof usePlayerPresentation>;
  interactions: ReturnType<typeof usePlayerInteractions>;
  moments: ReturnType<typeof usePlayerMoments>;
  preciseShift?: Animated.Value;
}

export const PlayerInteractionStack: React.FC<PlayerInteractionStackProps> = ({
  core,
  engines,
  presentation,
  interactions,
  moments,
  preciseShift,
}) => {
  const { route, colors, state, controls, hudRef, playerNote } = core;
  const { playerFit, updateSettings } = core;
  const { subs, cast, canCast, seeks, upNext, session } = engines;
  const { title } = presentation;
  const {
    subtitleSheetRef,
    castSheetRef,
    momentSheetRef,
    locked,
    setLocked,
    lastTouch,
    openReels,
    handleSeek,
  } = interactions;
  const { recording, stalled, timelineMarks } = moments;
  const playerLocked =
    state.isPreparing || route.isSwitchLoading || !state.isMediaReady;
  const applyLock = (next: boolean) => {
    setLocked(next);
    controls.interactControls();
    toast(
      next ? "Controls locked" : "Controls unlocked",
      next ? "warning" : "info",
      {
        label: next ? "Tap to unlock" : "Tap to lock",
        onPress: () => applyLock(!next),
      },
    );
  };

  return (
    <>
      <PlayerGestureHud
        ref={hudRef}
        onAnnounce={(message) => playerNote.showNotice(message)}
      />

      <PlayerStatusNote
        notice={playerNote.notice}
        progress={playerNote.progress}
        primaryColor={colors.primary}
      />

      <PlayerCastLayer
        cast={cast}
        subs={subs}
        session={session}
        imageUrl={core.media.movie?.large_cover_image}
      />

      <PlayerStatusOverlays
        cast={cast}
        state={state}
        stalled={stalled}
        lastTouch={lastTouch}
        upNext={upNext}
        route={route}
      />

      <PlayerGestureLayer
        hudRef={hudRef}
        controls={controls}
        session={session}
        seeks={seeks}
        locked={locked}
        onLockedTap={() => applyLock(true)}
        playerFit={playerFit}
        updateSettings={updateSettings}
        playerNote={playerNote}
      />

      <PlayerControlsLayer
        title={title}
        state={state}
        controls={controls}
        session={session}
        seeks={seeks}
        timelineMarks={timelineMarks}
        locked={locked}
        playerFit={playerFit}
        showCast={canCast}
        canOpenEpisodes={route.mediaType === "tv"}
        loading={playerLocked}
        onLockToggle={() => applyLock(!locked)}
        onSeek={handleSeek}
        onToggleResize={() => {
          const next = playerFit === "fill" ? "fit" : "fill";
          updateSettings({ playerFit: next });
        }}
        onOpenSubtitles={() => {
          state.setIsPlaying(false);
          subtitleSheetRef.current?.present();
        }}
        onMoment={() => {
          recording.startNew(state.currentTime);
          momentSheetRef.current?.present();
        }}
        onOpenEpisodes={() => {
          state.setIsPlaying(false);
          route.episodesSheetRef.current?.present();
        }}
        onOpenReels={openReels}
        onOpenCast={() => castSheetRef.current?.present()}
        preciseShift={preciseShift}
      />

      {playerLocked && <PlayerLoadGate />}

      <PlayerCastDeviceSheet
        sheetRef={castSheetRef}
        cast={cast}
        session={session}
      />
    </>
  );
};
