import { PlayerClipSheet } from "@/features/player/components/PlayerClipSheet";
import { PlayerDialogs } from "@/features/player/components/PlayerDialogs";
import { PlayerPhotoSheet } from "@/features/player/components/PlayerPhotoSheet";
import { PlayerSubtitlesLayer } from "@/features/player/components/PlayerSubtitlesLayer";
import { RecordingPillLayer } from "@/features/player/components/RecordingPillLayer";
import type { usePlayerClips } from "@/features/player/hooks/use-player-clips";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";

interface PlayerSheetStackProps {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
  interactions: ReturnType<typeof usePlayerInteractions>;
  clips: ReturnType<typeof usePlayerClips>;
}

export const PlayerSheetStack: React.FC<PlayerSheetStackProps> = ({
  core,
  engines,
  interactions,
  clips,
}) => {
  const { route, state, media, playerFit } = core;
  const { subs, upNext, session } = engines;
  const {
    subtitleSheetRef,
    clipSheetRef,
    setTipVisible,
    handleSelectSubtitleTrack,
    handleSeek,
  } = interactions;
  const { recording, photo, clipActions } = clips;

  return (
    <>
      <RecordingPillLayer
        recording={recording}
        currentTime={state.currentTime}
        duration={state.duration}
        isPlaying={state.isPlaying}
        onTogglePause={session.handlePlayPause}
        onOpen={() => {
          recording.setClipMinimised(false);
          clipSheetRef.current?.present();
        }}
        onStop={(endAt) => {
          recording.setClipEnd(endAt);
          recording.setClipMessage(null);
          recording.setClipMinimised(false);
          clipSheetRef.current?.present();
        }}
        onDiscard={() => recording.setConfirmDiscardClip(true)}
      />

      <PlayerClipSheet
        sheetRef={clipSheetRef}
        recording={recording}
        actions={clipActions}
        currentTime={state.currentTime}
        duration={state.duration}
        seekTo={handleSeek}
        setIsPlaying={state.setIsPlaying}
      />

      <PlayerPhotoSheet
        photo={photo}
        cues={subs.subtitleCues}
        subtitlePrefs={subs.subtitlePrefs}
      />

      <PlayerSubtitlesLayer
        subs={subs}
        state={state}
        route={route}
        media={media}
        upNext={upNext}
        playerFit={playerFit}
        sheetRef={subtitleSheetRef}
        onSelectTrack={handleSelectSubtitleTrack}
      />

      <PlayerDialogs
        route={route}
        movie={media.movie}
        state={state}
        session={session}
        recording={recording}
        onTipVisibilityChange={setTipVisible}
      />
    </>
  );
};
