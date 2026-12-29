import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import type { RefObject } from "react";
import { EpisodesSheet } from "@/features/player/components/EpisodesSheet";
import { SubtitleOverlay } from "@/features/player/components/SubtitleOverlay";
import { SubtitleSheet } from "@/features/player/components/SubtitleSheet";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import type { usePlayerMedia } from "@/features/player/hooks/use-player-media";
import type { PlayerRoute } from "@/features/player/hooks/use-player-route";
import type { useSubtitleSession } from "@/features/player/hooks/use-subtitle-session";
import type { useUpNext } from "@/features/player/hooks/use-up-next";

interface PlayerSubtitlesLayerProps {
  subs: ReturnType<typeof useSubtitleSession>;
  state: ReturnType<typeof usePlaybackState>;
  route: PlayerRoute;
  media: ReturnType<typeof usePlayerMedia>;
  upNext: ReturnType<typeof useUpNext>;
  playerFit: string;
  sheetRef: RefObject<BottomSheetModal | null>;
  onSelectTrack: (id: string) => void;
}

export const PlayerSubtitlesLayer: React.FC<PlayerSubtitlesLayerProps> = ({
  subs,
  state,
  route,
  media,
  upNext,
  playerFit,
  sheetRef,
  onSelectTrack,
}) => {
  const statusText =
    subs.subtitleStatus === "loading"
      ? "Looking for a subtitle…"
      : subs.subtitleStatus === "none"
        ? "No subtitle found for this title. Pick a track above or add a file."
        : subs.subtitleStatus === "found"
          ? `Auto-fetched ${subs.autoSubtitle?.language ?? ""} subtitle.`
          : null;

  return (
    <>
      {subs.selectedSubtitleTrack === "external" && (
        <SubtitleOverlay
          cues={subs.subtitleCues}
          currentTime={state.currentTime}
          delay={subs.subtitlePrefs.delay}
          enabled={subs.subtitlePrefs.enabled}
          fontSize={subs.subtitlePrefs.fontSize}
          color={subs.subtitlePrefs.color}
          backgroundOpacity={subs.subtitlePrefs.backgroundOpacity}
          position={subs.subtitlePrefs.position}
          isFill={playerFit === "fill"}
        />
      )}

      <SubtitleSheet
        ref={sheetRef}
        statusText={statusText}
        tracks={subs.subtitleTracks}
        selectedTrackId={subs.selectedSubtitleTrack}
        onSelectTrack={onSelectTrack}
        enabled={subs.subtitlePrefs.enabled}
        onToggleEnabled={(enabled) => subs.updateSubtitlePrefs({ enabled })}
        delay={subs.subtitlePrefs.delay}
        onChangeDelay={(delay) =>
          subs.updateSubtitlePrefs({
            delay: Math.min(10, Math.max(-10, delay)),
          })
        }
        position={subs.subtitlePrefs.position}
        onChangePosition={(position) =>
          subs.updateSubtitlePrefs({
            position: Math.min(80, Math.max(2, position)),
          })
        }
      />

      {route.mediaType === "tv" && media.movie && (
        <EpisodesSheet
          key={route.activeSeason ?? 1}
          ref={route.episodesSheetRef}
          movie={media.movie}
          initialSeason={route.activeSeason ?? 1}
          onSelect={(targetSeason, targetEpisode) => {
            route.episodesSheetRef.current?.dismiss();
            upNext.setUpNextDismissed(false);
            upNext.switchToEpisode(targetSeason, targetEpisode);
          }}
        />
      )}
    </>
  );
};
