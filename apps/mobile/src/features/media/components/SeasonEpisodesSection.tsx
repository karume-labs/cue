import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useMemo, useRef, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { EpisodeActionsSheet } from "@/features/media/components/EpisodeActionsSheet";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import { watchKeyFor } from "@/features/media/services/pickSource/nextEpisode";
import { hasAired } from "@/features/media/utils/release";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie, TvEpisode } from "@/types/movie";

const PAGE_SIZE = 50;

export type SortKey = "episode" | "rating" | "date";

export type EpisodeStatusFilter = "all" | "watched" | "unwatched";

export const SORT_LABELS: Record<SortKey, string> = {
  episode: "Episode",
  rating: "Rating",
  date: "Air Date",
};

// Enough rows to fill the screen under the header while episodes load, so
// there is no empty black area below the placeholders.
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Same shape as EpisodeRow: 96 dp still with its episode badge, a title line,
// the rating and date chips, two overview lines and the three buttons on the
// right (Play, watched, more). The layout does not move when the real
// episodes arrive.
export const EpisodeRowSkeleton = () => (
  <View className="flex-row gap-3 py-3 border-b border-border/40">
    <View className="flex-1 flex-row gap-3">
      <View className="size-24">
        <Skeleton className="size-24 rounded-md" />
        {/* Plain View does the absolute placement: Skeleton puts className on
            its inner view, so an absolute Skeleton fell below the thumbnail. */}
        <View className="absolute top-1 left-1">
          <Skeleton className="h-[22px] w-7 rounded-md bg-foreground/20" />
        </View>
      </View>
      <View className="flex-1 justify-center">
        <Skeleton className="h-[22px] w-3/4 rounded-md" />
        <View className="flex-row items-center gap-2 mt-1">
          <Skeleton className="h-6 w-14 rounded-md" />
          <Skeleton className="h-[18px] w-16 rounded-md" />
        </View>
        <View className="mt-1">
          <Skeleton className="h-[18px] w-full rounded-md" />
          <Skeleton className="h-[18px] w-5/6 rounded-md" />
        </View>
      </View>
    </View>
    <View className="items-center justify-center gap-2">
      <Skeleton className="size-11 rounded-md" />
      <Skeleton className="size-10 rounded-md" />
      <Skeleton className="size-10 rounded-md" />
    </View>
  </View>
);

interface SeasonEpisodesSectionProps {
  movie: Movie | null;
  season: number;
  episodes: TvEpisode[] | undefined;
  isLoading: boolean;
  /** Episode number currently resolving a source (spinner on its play button). */
  loadingEpisode?: number | null;
  /** Episode number currently resolving a source for download. */
  loadingDownloadEpisode?: number | null;
  onPlayEpisode: (episode: TvEpisode) => void;
  onDownloadEpisode?: (episode: TvEpisode) => void;
  onOpenSources?: (episode: TvEpisode) => void;
  searchQuery: string;
  sortBy: SortKey;
  status?: EpisodeStatusFilter;
}

export const SeasonEpisodesSection = ({
  movie,
  season,
  episodes,
  isLoading,
  loadingEpisode,
  loadingDownloadEpisode,
  onPlayEpisode,
  onDownloadEpisode,
  onOpenSources,
  searchQuery,
  sortBy,
  status = "all",
}: SeasonEpisodesSectionProps) => {
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const mediaId = movie ? `${movie.mediaType}:${movie.tmdbId}` : null;

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  // The row opened its "more" sheet. `null` means the sheet is closed.
  const [actionEpisode, setActionEpisode] = useState<TvEpisode | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);

  // Set the episode first so the sheet has its content, then open it from the
  // press itself. Both happen in the same render batch.
  const openActions = (episode: TvEpisode) => {
    setActionEpisode(episode);
    actionsSheetRef.current?.present();
  };

  const progressFor = (episode: TvEpisode): number | undefined => {
    if (!mediaId) return undefined;
    const entry =
      watchHistory[watchKeyFor(mediaId, season, episode.episodeNumber)];
    if (!entry?.currentTime) return undefined;
    const runtime =
      (episode.runtime > 0 ? episode.runtime : (movie?.runtime ?? 0)) * 60;
    if (runtime <= 0) return undefined;
    return (entry.currentTime / runtime) * 100;
  };

  const runtimeSecondsFor = (episode: TvEpisode): number =>
    (episode.runtime > 0 ? episode.runtime : (movie?.runtime ?? 0)) * 60;

  // Finished episodes and episodes marked by hand both count as watched.
  const isWatched = (episode: TvEpisode): boolean => {
    if (!mediaId) return false;
    const entry =
      watchHistory[watchKeyFor(mediaId, season, episode.episodeNumber)];
    if (!entry) return false;
    if (entry.watched) return true;
    const runtime = runtimeSecondsFor(episode);
    return runtime > 0 && entry.currentTime / runtime >= 0.95;
  };

  const processedEpisodes = useMemo(() => {
    if (!episodes) return [];
    let result = [...episodes];

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (ep) =>
          ep.name?.toLowerCase().includes(q) ||
          String(ep.episodeNumber).includes(q),
      );
    }

    // Filter by watched state
    if (status !== "all" && mediaId) {
      result = result.filter((ep) => {
        const entry =
          watchHistory[watchKeyFor(mediaId, season, ep.episodeNumber)];
        let watched = false;
        if (entry) {
          if (entry.watched) {
            watched = true;
          } else {
            const runtime =
              (ep.runtime > 0 ? ep.runtime : (movie?.runtime ?? 0)) * 60;
            watched = runtime > 0 && entry.currentTime / runtime >= 0.95;
          }
        }
        return status === "watched" ? watched : !watched;
      });
    }

    // Sort
    switch (sortBy) {
      case "rating":
        result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
      case "date":
        result.sort(
          (a, b) =>
            (b.airDate ?? "").localeCompare(a.airDate ?? "") ||
            b.episodeNumber - a.episodeNumber,
        );
        break;
      default:
        result.sort((a, b) => a.episodeNumber - b.episodeNumber);
        break;
    }

    return result;
  }, [
    episodes,
    searchQuery,
    sortBy,
    status,
    mediaId,
    season,
    watchHistory,
    movie,
  ]);

  const visibleEpisodes = useMemo(
    () => processedEpisodes.slice(0, visibleCount),
    [processedEpisodes, visibleCount],
  );

  const hasMore = visibleCount < processedEpisodes.length;

  if (isLoading) {
    return (
      <View>
        {SKELETON_ROWS.map((row) => (
          <EpisodeRowSkeleton key={`skeleton-row-${row}`} />
        ))}
      </View>
    );
  }

  if (!episodes || episodes.length === 0) {
    return (
      <View className="items-center justify-center px-8 py-10 gap-2">
        <Text className="text-foreground font-bold text-[17px] leading-[24px]">
          No episode info
        </Text>
        <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
          TMDB didn't return episode metadata for Season {season}. You can still
          pick a source from the full list.
        </Text>
      </View>
    );
  }

  // Plain rows, not a FlashList: a virtualized list cannot measure itself in
  // every parent this section lives in (the season screen and the detail
  // screen's scroll view), and the rows it failed to draw left the page blank.
  return (
    <>
      <View>
        {visibleEpisodes.map((episode) => {
          // An episode whose air date is in the future has no source to play or
          // download, so its row offers only the date.
          const aired = hasAired(episode.airDate);
          return (
            <EpisodeRow
              key={String(episode.id)}
              episode={episode}
              loading={loadingEpisode === episode.episodeNumber}
              downloading={loadingDownloadEpisode === episode.episodeNumber}
              progress={progressFor(episode)}
              onPlay={() => onPlayEpisode(episode)}
              onMore={() => openActions(episode)}
              watched={isWatched(episode)}
              notAired={!aired}
              onToggleWatched={
                mediaId
                  ? () => {
                      const next = !isWatched(episode);
                      setWatched(
                        watchKeyFor(mediaId, season, episode.episodeNumber),
                        next,
                        movie ?? undefined,
                        runtimeSecondsFor(episode),
                      );
                      toast(
                        next
                          ? `Episode ${episode.episodeNumber} marked watched`
                          : `Episode ${episode.episodeNumber} marked unwatched`,
                        "success",
                      );
                    }
                  : undefined
              }
            />
          );
        })}
      </View>

      {hasMore ? (
        <View className="py-4 items-center">
          <TouchableOpacity
            onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
            activeOpacity={0.7}
            className="min-h-10 px-4 justify-center bg-muted border border-border/60 rounded-xs"
          >
            <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
              Show more ({processedEpisodes.length - visibleCount} left)
            </Text>
          </TouchableOpacity>
        </View>
      ) : processedEpisodes.length > 0 ? (
        <View className="py-4 items-center">
          <Text className="text-muted-foreground text-[13px] leading-[18px]">
            {processedEpisodes.length} episodes
          </Text>
        </View>
      ) : null}

      {processedEpisodes.length === 0 && (searchQuery || status !== "all") ? (
        <View className="items-center py-10 px-8">
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            {searchQuery
              ? `No episodes match "${searchQuery}"`
              : status === "watched"
                ? "No watched episodes in this season"
                : "No unwatched episodes in this season"}
          </Text>
        </View>
      ) : null}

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
                  watchKeyFor(mediaId, season, actionEpisode.episodeNumber),
                  next,
                  movie ?? undefined,
                  runtimeSecondsFor(actionEpisode),
                );
                toast(
                  next
                    ? `Episode ${actionEpisode.episodeNumber} marked watched`
                    : `Episode ${actionEpisode.episodeNumber} marked unwatched`,
                  "success",
                );
              }
            : undefined
        }
      />
    </>
  );
};
