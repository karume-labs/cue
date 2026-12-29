import { PausedCredit } from "@/features/player/components/PausedCredit";
import { PlayerSpinnerOverlay } from "@/features/player/components/PlayerSpinnerOverlay";
import { UpNextCard } from "@/features/player/components/UpNextCard";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { usePlayerCast } from "@/features/player/hooks/use-player-cast";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import type { useUpNext } from "@/features/player/hooks/use-up-next";

interface PlayerStatusOverlaysProps {
  cast: ReturnType<typeof usePlayerCast>;
  state: ReturnType<typeof usePlaybackState>;
  stalled: boolean;
  lastTouch: number;
  upNext: ReturnType<typeof useUpNext>;
  route: PlayerRoute;
  imageUri?: string;
  playerFit: string;
}

export const PlayerStatusOverlays: React.FC<PlayerStatusOverlaysProps> = ({
  cast,
  state,
  stalled,
  lastTouch,
  upNext,
  route,
  imageUri,
  playerFit,
}) => {
  const { nextEpisode } = upNext;

  return (
    <>
      <PlayerSpinnerOverlay
        show={
          !route.isSwitchLoading &&
          (state.isPreparing || state.isBuffering || stalled) &&
          !cast.isCasting
        }
        imageUri={imageUri}
        playerFit={playerFit}
      />

      <PausedCredit
        paused={!state.isPlaying && !state.ended && !cast.isCasting}
        touchedAt={lastTouch}
      />

      {/* Up Next - over the last seconds of an episode, so the next one
          starts the moment this one ends (shows only, outside a queue) */}
      {nextEpisode && upNext.upNextVisible && (
        <UpNextCard
          episode={nextEpisode}
          countdown={upNext.upNextCountdown}
          onDismiss={() => upNext.setUpNextDismissed(true)}
          onPlay={() =>
            upNext.switchToEpisode(
              nextEpisode.seasonNumber,
              nextEpisode.episodeNumber,
            )
          }
        />
      )}

      <PlayerSpinnerOverlay
        show={route.isSwitchLoading}
        dimmed
        imageUri={imageUri}
        playerFit={playerFit}
      />
    </>
  );
};
