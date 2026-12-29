import { EpisodeActionsSheet } from "@/features/media/components/EpisodeActionsSheet";
import { downloadEpisode } from "@/features/media/services/pick-source/download-actions";
import { watchKeyFor } from "@/features/media/services/pick-source/next-episode";
import { EpisodesSheetContentPart4 } from "@/features/player/components/EpisodesSheetContentPart4";
import type { useEpisodesSheetState } from "@/features/player/components/EpisodesSheetState";
import { toast } from "@/features/shared/store/toast-store";

interface EpisodesSheetContentProps {
  state: ReturnType<typeof useEpisodesSheetState>;
}

export const EpisodesSheetContent = ({ state }: EpisodesSheetContentProps) => {
  const {
    actionEpisode,
    actionsSheetRef,
    activeSeason,
    downloadingEpisode,
    isWatched,
    mediaId,
    movie,
    pick,
    preferredQuality,
    setActionEpisode,
    setDownloadingEpisode,
    setWatched,
  } = state;
  return (
    <>
      <EpisodesSheetContentPart4 state={state} />

      <EpisodeActionsSheet
        ref={actionsSheetRef}
        episode={actionEpisode}
        watched={actionEpisode ? isWatched(actionEpisode) : false}
        shareTitle={movie.title}
        shareMovie={movie}
        onPlay={actionEpisode ? () => pick(actionEpisode) : undefined}
        onClose={() => setActionEpisode(null)}
        onDownload={() => {
          if (!actionEpisode || downloadingEpisode != null) return;
          const target = actionEpisode;
          setDownloadingEpisode(target.episodeNumber);
          void downloadEpisode(
            movie,
            activeSeason,
            target.episodeNumber,
            preferredQuality,
          )
            .then((result) => {
              if (result === "started") {
                toast(
                  `Downloading episode ${target.episodeNumber}.`,
                  "success",
                );
              }
            })
            .catch((error) => {
              toast(
                error instanceof Error && error.message
                  ? error.message
                  : "Could not start this download.",
                "error",
              );
            })
            .finally(() => setDownloadingEpisode(null));
        }}
        onToggleWatched={
          actionEpisode
            ? () => {
                const next = !isWatched(actionEpisode);
                setWatched(
                  watchKeyFor(
                    mediaId,
                    activeSeason,
                    actionEpisode.episodeNumber,
                  ),
                  next,
                  movie,
                  (actionEpisode.runtime > 0
                    ? actionEpisode.runtime
                    : (movie.runtime ?? 0)) * 60,
                );
                toast(
                  next
                    ? `Episode ${actionEpisode.episodeNumber} marked watched.`
                    : `Episode ${actionEpisode.episodeNumber} marked unwatched.`,
                  "success",
                );
              }
            : undefined
        }
      />
    </>
  );
};
