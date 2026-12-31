import { EpisodeActionsSheet } from "@/features/media/components/EpisodeActionsSheet";
import { SeasonEpisodesSectionContentPart2 } from "@/features/media/components/SeasonEpisodesSectionContentPart2";
import type { useSeasonEpisodesSectionState } from "@/features/media/components/SeasonEpisodesSectionState";
import {
  episodeSeasonOf,
  episodeWatchedToast,
} from "@/features/media/components/season-episode-helpers";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { hasAired } from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toast-store";

interface SeasonEpisodesSectionContentProps {
  state: ReturnType<typeof useSeasonEpisodesSectionState>;
}

export const SeasonEpisodesSectionContent = ({
  state,
}: SeasonEpisodesSectionContentProps) => {
  const {
    actionEpisode,
    actionsSheetRef,
    isWatched,
    mediaId,
    movie,
    onDownloadEpisode,
    onOpenSources,
    onPlayEpisode,
    runtimeSecondsFor,
    season,
    setActionEpisode,
    setWatched,
    showSeasonBadge = false,
  } = state;
  return (
    <>
      <SeasonEpisodesSectionContentPart2 state={state} />

      <EpisodeActionsSheet
        ref={actionsSheetRef}
        episode={actionEpisode}
        watched={actionEpisode ? isWatched(actionEpisode) : false}
        shareTitle={movie?.title}
        shareMovie={movie ?? undefined}
        onPlay={
          actionEpisode && hasAired(actionEpisode.airDate)
            ? () => onPlayEpisode(actionEpisode)
            : undefined
        }
        onClose={() => setActionEpisode(null)}
        onOpenSources={
          onOpenSources && actionEpisode && hasAired(actionEpisode.airDate)
            ? () => onOpenSources(actionEpisode)
            : undefined
        }
        onDownload={
          onDownloadEpisode && actionEpisode && hasAired(actionEpisode.airDate)
            ? () => onDownloadEpisode(actionEpisode)
            : undefined
        }
        onToggleWatched={
          mediaId && actionEpisode
            ? () => {
                const next = !isWatched(actionEpisode);
                setWatched(
                  watchKeyFor(
                    mediaId,
                    episodeSeasonOf(actionEpisode, season),
                    actionEpisode.episodeNumber,
                  ),
                  next,
                  movie ?? undefined,
                  runtimeSecondsFor(actionEpisode),
                );
                toast(
                  episodeWatchedToast(
                    actionEpisode,
                    season,
                    Boolean(showSeasonBadge),
                    next,
                  ),
                  "success",
                );
              }
            : undefined
        }
      />
    </>
  );
};
