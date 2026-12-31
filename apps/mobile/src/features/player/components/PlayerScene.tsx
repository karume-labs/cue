import { useRef } from "react";
import { Animated, View } from "react-native";
import { PlayerInteractionStack } from "@/features/player/components/PlayerInteractionStack";
import { PlayerLoadGate } from "@/features/player/components/PlayerLoadGate";
import { PlayerSheetStack } from "@/features/player/components/PlayerSheetStack";
import { PlayerSpinnerOverlay } from "@/features/player/components/PlayerSpinnerOverlay";
import { PlayerUnavailable } from "@/features/player/components/PlayerUnavailable";
import { PlayerVideoLayer } from "@/features/player/components/PlayerVideoLayer";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerEngines } from "@/features/player/hooks/use-player-engines";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import type { usePlayerMoments } from "@/features/player/hooks/use-player-moments";
import type { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";

interface PlayerSceneProps {
  core: ReturnType<typeof usePlayerCore>;
  engines: ReturnType<typeof usePlayerEngines>;
  presentation: ReturnType<typeof usePlayerPresentation>;
  interactions: ReturnType<typeof usePlayerInteractions>;
  moments: ReturnType<typeof usePlayerMoments>;
}

export const PlayerScene: React.FC<PlayerSceneProps> = ({
  core,
  engines,
  presentation,
  interactions,
  moments,
}) => {
  const { route, orientationReady, media, state, playerFit, videoKey } = core;
  // Shared lift: the video, controls and filmstrip all read this value, so the
  // pull reveal moves them together at 60fps.
  const preciseShift = useRef(new Animated.Value(0)).current;
  const { subs, cast, session } = engines;
  const { metaTitle, artist, subtitleStyle } = presentation;
  const { setLastTouch, tipVisible, handlePictureInPictureStatusChanged } =
    interactions;

  // Keep the native video mounted behind the orientation gate. It is hidden
  // by the black screen, but PiP can still start during that short wait. The
  // same element is the first child of both returns, so the Video instance is
  // reused instead of restarted when the player UI appears.
  const videoLayer = (
    <PlayerVideoLayer
      state={state}
      session={session}
      subs={subs}
      videoKey={videoKey}
      playerFit={playerFit}
      tipVisible={tipVisible}
      orientationReady={orientationReady}
      pipRevision={session.pipRevision}
      isCasting={cast.isCasting}
      metaTitle={metaTitle}
      artist={artist}
      imageUri={media.movie?.large_cover_image}
      subtitleStyle={subtitleStyle}
      onPictureInPictureStatusChanged={handlePictureInPictureStatusChanged}
      preciseShift={preciseShift}
    />
  );

  if (!orientationReady) {
    // Black until landscape, with the player still mounted for PiP.
    return (
      <View className="flex-1 bg-black">
        {videoLayer}
        {!state.isMediaReady && <PlayerLoadGate />}
      </View>
    );
  }

  // Local playback resolves its movie from persisted state, so never block on
  // the network query; only the stream flow waits for TMDB metadata. A direct
  // link from the user's own source needs no record at all.
  if (route.isLocal && !media.movie && !route.isDirect) {
    return <PlayerUnavailable onBack={session.handleBack} />;
  }
  if (
    !route.isLocal &&
    !route.isDirect &&
    (media.isQueryLoading || !media.movie)
  ) {
    return (
      <View className="flex-1 bg-black">
        {videoLayer}
        <PlayerSpinnerOverlay show />
        <PlayerLoadGate />
      </View>
    );
  }

  const stackProps = { core, engines, presentation, interactions, moments };

  return (
    <View
      className="flex-1 bg-black"
      onTouchStart={() => setLastTouch(Date.now())}
    >
      {videoLayer}
      <PlayerInteractionStack {...stackProps} preciseShift={preciseShift} />
      <PlayerSheetStack {...stackProps} />
    </View>
  );
};
