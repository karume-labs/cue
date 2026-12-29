import { CastBackdrop } from "@/features/player/components/CastBackdrop";
import { CastOverlay } from "@/features/player/components/CastOverlay";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { usePlayerCast } from "@/features/player/hooks/use-player-cast";
import type { useSubtitleSession } from "@/features/player/hooks/use-subtitle-session";
import { castSetMuted, castSetVolume } from "@/services/cast-service";

interface PlayerCastLayerProps {
  cast: ReturnType<typeof usePlayerCast>;
  subs: ReturnType<typeof useSubtitleSession>;
  session: ReturnType<typeof usePlaybackSession>;
  imageUrl?: string;
}

export const PlayerCastLayer: React.FC<PlayerCastLayerProps> = ({
  cast,
  subs,
  session,
  imageUrl,
}) => {
  const activeSubtitleLabel =
    subs.selectedSubtitleTrack !== "off"
      ? (subs.subtitleTracks.find((t) => t.id === subs.selectedSubtitleTrack)
          ?.label ?? null)
      : null;

  return (
    <>
      {cast.isCasting && <CastBackdrop imageUrl={imageUrl} />}
      {cast.isCasting && cast.castDevice && (
        <CastOverlay
          deviceName={cast.castDevice.friendlyName}
          volume={cast.castVolume}
          onVolumeChange={(v) => {
            cast.setCastVolume(v);
            if (cast.castClient) castSetVolume(cast.castClient, v);
          }}
          muted={cast.castMuted}
          onToggleMute={() => {
            const next = !cast.castMuted;
            cast.setCastMuted(next);
            if (cast.castClient) castSetMuted(cast.castClient, next);
          }}
          activeSubtitleLabel={activeSubtitleLabel}
          onStopCast={session.handleStopCast}
        />
      )}
    </>
  );
};
