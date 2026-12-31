import { useEffect } from "react";
import type { Animated } from "react-native";
import { PlayerControls } from "@/features/player/components/PlayerControls";
import type { useControlsVisibility } from "@/features/player/hooks/use-controls-visibility";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { useSeekGestures } from "@/features/player/hooks/use-seek-gestures";
import type { buildTimelineMarks } from "@/features/player/lib/timeline-marks";

interface PlayerControlsLayerProps {
  title: string;
  state: ReturnType<typeof usePlaybackState>;
  controls: ReturnType<typeof useControlsVisibility>;
  session: ReturnType<typeof usePlaybackSession>;
  seeks: ReturnType<typeof useSeekGestures>;
  timelineMarks: ReturnType<typeof buildTimelineMarks>;
  locked: boolean;
  playerFit: string;
  showCast: boolean;
  canOpenEpisodes: boolean;
  loading: boolean;
  onLockToggle: () => void;
  onSeek: (time: number) => void;
  onToggleResize: () => void;
  onOpenSubtitles: () => void;
  onMoment: () => void;
  onOpenEpisodes?: () => void;
  onOpenReels: () => void;
  onOpenCast: () => void;
  preciseShift?: Animated.Value;
}

export const PlayerControlsLayer: React.FC<PlayerControlsLayerProps> = ({
  title,
  state,
  controls,
  session,
  seeks,
  timelineMarks,
  locked,
  playerFit,
  showCast,
  canOpenEpisodes,
  loading,
  onLockToggle,
  onSeek,
  onToggleResize,
  onOpenSubtitles,
  onMoment,
  onOpenEpisodes,
  onOpenReels,
  onOpenCast,
  preciseShift,
}) => {
  // After the media loads, give the controls the full hide delay.
  const { interactControls } = controls;
  useEffect(() => {
    if (!loading) interactControls();
  }, [loading, interactControls]);

  return (
    <PlayerControls
      title={title}
      isPlaying={state.isPlaying}
      ended={state.ended}
      currentTime={state.currentTime}
      duration={state.duration}
      playableDuration={state.playableDuration}
      showControls={locked || controls.showControls}
      loading={loading}
      rate={state.rate}
      marks={timelineMarks}
      locked={locked}
      onToggleLock={onLockToggle}
      onPlayPause={session.handlePlayPause}
      onReplay={session.handleReplay}
      onCycleRate={session.cycleRate}
      onSeek={onSeek}
      onBack={session.handleBack}
      isFill={playerFit === "fill"}
      onToggleResize={onToggleResize}
      onOpenSubtitles={onOpenSubtitles}
      onMoment={onMoment}
      onOpenEpisodes={canOpenEpisodes ? onOpenEpisodes : undefined}
      onOpenReels={onOpenReels}
      onPip={session.enterPictureInPicture}
      showCast={showCast}
      onOpenCast={onOpenCast}
      thumbnailSource={state.videoSource}
      onControlsInteract={controls.interactControls}
      seekTarget={seeks.seekTarget}
      seekDelta={seeks.seekDelta}
      seekDirection={seeks.seekDirection}
      seekPillAnim={seeks.seekPillAnim}
      seekPillProgress={seeks.seekPillProgress}
      preciseShift={preciseShift}
    />
  );
};
