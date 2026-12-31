import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CarouselBar } from "@/features/photo-carousel/CarouselBar";
import { PlayerBoostWarningSheet } from "@/features/player/components/PlayerBoostWarningSheet";
import { PlayerDialogs } from "@/features/player/components/PlayerDialogs";
import { PlayerMomentSheet } from "@/features/player/components/PlayerMomentSheet";
import { PlayerPhotoSheet } from "@/features/player/components/PlayerPhotoSheet";
import { PlayerSubtitlesLayer } from "@/features/player/components/PlayerSubtitlesLayer";
import { RecordingPillLayer } from "@/features/player/components/RecordingPillLayer";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import type { usePlayerMoments } from "@/features/player/hooks/use-player-moments";

interface PlayerSheetStackProps {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
  interactions: ReturnType<typeof usePlayerInteractions>;
  moments: ReturnType<typeof usePlayerMoments>;
}

export const PlayerSheetStack: React.FC<PlayerSheetStackProps> = ({
  core,
  engines,
  interactions,
  moments,
}) => {
  const insets = useSafeAreaInsets();
  const { route, state, media, playerFit } = core;
  const { subs, upNext, session } = engines;
  const {
    subtitleSheetRef,
    momentSheetRef,
    setTipVisible,
    handleSelectSubtitleTrack,
    handleSeek,
  } = interactions;
  const { recording, photo, momentActions } = moments;

  return (
    <>
      <RecordingPillLayer
        recording={recording}
        currentTime={state.currentTime}
        duration={state.duration}
        isPlaying={state.isPlaying}
        onTogglePause={session.handlePlayPause}
        onOpen={() => {
          recording.setMomentMinimised(false);
          momentSheetRef.current?.present();
        }}
        onStop={(endAt) => {
          recording.setMomentEnd(endAt);
          recording.setMomentMessage(null);
          recording.setMomentMinimised(false);
          momentSheetRef.current?.present();
        }}
        onDiscard={() => recording.setConfirmDiscardMoment(true)}
      />

      <PlayerMomentSheet
        sheetRef={momentSheetRef}
        recording={recording}
        actions={momentActions}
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

      <View
        pointerEvents="box-none"
        className="absolute left-3 right-3 z-20"
        style={{ top: insets.top + 56 }}
      >
        <CarouselBar />
      </View>

      <PlayerDialogs
        route={route}
        movie={media.movie}
        state={state}
        session={session}
        recording={recording}
        onTipVisibilityChange={setTipVisible}
      />

      <PlayerBoostWarningSheet />
    </>
  );
};
