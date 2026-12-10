import { FlashList } from "@shopify/flash-list";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { EpisodeActionsSheet } from "@/features/media/components/EpisodeActionsSheet";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import { watchKeyFor } from "@/features/media/services/pickSource/nextEpisode";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie, TvEpisode } from "@/types/movie";

const PAGE_SIZE = 50;

export type SortKey = "episode" | "rating" | "date";

export const SORT_LABELS: Record<SortKey, string> = {
  episode: "Episode",
  rating: "Rating",
  date: "Air Date",
};

const SKELETON_ROWS = [0, 1, 2, 3, 4];

// Mirrors EpisodeRow: thumbnail with the episode number badge, title, rating
// and date line, two summary lines, and the more and play buttons.
const EpisodeRowSkeleton = () => (
  <View className="flex-row gap-3 py-3 px-5 border-b border-border/40">
    <View className="size-24 rounded-lg bg-muted/40 overflow-hidden">
      <Skeleton className="w-8 h-4 m-1 rounded-md" />
    </View>
    <View className="flex-1 justify-center gap-2">
      <Skeleton className="w-32 h-4" />
      <View className="flex-row items-center gap-2">
        <Skeleton className="w-10 h-3" />
        <Skeleton className="w-16 h-3" />
      </View>
      <Skeleton className="w-full h-3" />
      <Skeleton className="w-3/4 h-3" />
    </View>
    <View className="items-center justify-center gap-2">
      <Skeleton className="size-10 rounded-xl" />
      <Skeleton className="size-11 rounded-xl" />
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
  onPlayEpisode: (episode: TvEpisode) => void;
  onDownloadEpisode?: (episode: TvEpisode) => void;
  onOpenSources?: (episode: TvEpisode) => void;
  searchQuery: string;
  sortBy: SortKey;
}

export const SeasonEpisodesSection = ({
  movie,
  season,
  episodes,
  isLoading,
  loadingEpisode,
  onPlayEpisode,
  onDownloadEpisode,
  onOpenSources,
  searchQuery,
  sortBy,
}: SeasonEpisodesSectionProps) => {
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const mediaId = movie ? `${movie.mediaType}:${movie.tmdbId}` : null;

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  // The row opened its "more" sheet. `null` means the sheet is closed.
  const [actionEpisode, setActionEpisode] = useState<TvEpisode | null>(null);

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
  }, [episodes, searchQuery, sortBy]);

  const visibleEpisodes = useMemo(
    () => processedEpisodes.slice(0, visibleCount),
    [processedEpisodes, visibleCount],
  );

  // FlashList skips re-rendering cells unless `data` or `extraData` changes.
  // Progress (watchHistory) and the per-row spinner (loadingEpisode) are state
  // outside the data array, so surface them here or rows go stale (buttons keep
  // showing the old spinner / progress appears late after leaving the player).
  const extraData = useMemo(
    () => ({ watchHistory, loadingEpisode, mediaId, season }),
    [watchHistory, loadingEpisode, mediaId, season],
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

  return (
    <>
      <FlashList
        data={visibleEpisodes}
        keyExtractor={(item) => String(item.id)}
        extraData={extraData}
        onEndReached={() => {
          if (hasMore) setVisibleCount((c) => c + PAGE_SIZE);
        }}
        onEndReachedThreshold={0.5}
        renderItem={({ item: episode }) => (
          <EpisodeRow
            episode={episode}
            loading={loadingEpisode === episode.episodeNumber}
            progress={progressFor(episode)}
            onPlay={() => onPlayEpisode(episode)}
            onMore={() => setActionEpisode(episode)}
            watched={isWatched(episode)}
          />
        )}
        ListFooterComponent={
          hasMore ? (
            <View className="py-4 items-center">
              <Text className="text-muted-foreground text-[13px] leading-[18px]">
                {visibleCount} of {processedEpisodes.length}
              </Text>
            </View>
          ) : processedEpisodes.length > 0 ? (
            <View className="py-4 items-center">
              <Text className="text-muted-foreground text-[13px] leading-[18px]">
                {processedEpisodes.length} episodes
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          searchQuery ? (
            <View className="items-center py-10 px-8">
              <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                No episodes match "{searchQuery}"
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingHorizontal: 20 }}
      />

      <EpisodeActionsSheet
        episode={actionEpisode}
        watched={actionEpisode ? isWatched(actionEpisode) : false}
        onClose={() => setActionEpisode(null)}
        onOpenSources={
          onOpenSources && actionEpisode
            ? () => onOpenSources(actionEpisode)
            : undefined
        }
        onDownload={
          onDownloadEpisode && actionEpisode
            ? () => onDownloadEpisode(actionEpisode)
            : undefined
        }
        onToggleWatched={
          mediaId && actionEpisode
            ? () =>
                setWatched(
                  watchKeyFor(mediaId, season, actionEpisode.episodeNumber),
                  !isWatched(actionEpisode),
                  movie ?? undefined,
                  runtimeSecondsFor(actionEpisode),
                )
            : undefined
        }
      />
    </>
  );
};
