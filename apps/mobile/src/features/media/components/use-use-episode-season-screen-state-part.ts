import { useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useMovieDetailsQuery,
  useSeasonEpisodesQuery,
} from "@/features/discover/services/queries";
import type {
  EpisodeStatusFilter,
  SeasonEpisodesSectionHandle,
  SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import { useAllSeasonEpisodes } from "@/features/media/hooks/use-all-season-episodes";
import {
  seasonsWith,
  showSeasonNumbers,
} from "@/features/media/utils/show-seasons";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { MediaType } from "@/types/movie";

export const useEpisodeSeasonScreenStatePart = () => {
  const {
    type,
    id,
    season: seasonParam,
    torrentHash,
    torrentMagnet,
  } = useLocalSearchParams<{
    type: string;
    id: string;
    season?: string;
    torrentHash?: string;
    torrentMagnet?: string;
  }>();
  const mediaType: MediaType =
    (Array.isArray(type) ? type[0] : type) === "tv" ? "tv" : "movie";
  const tmdbId = Number(Array.isArray(id) ? id[0] : id);
  const season = Number(
    Array.isArray(seasonParam) ? seasonParam[0] : seasonParam,
  );
  const packHash = Array.isArray(torrentHash) ? torrentHash[0] : torrentHash;
  const rawMagnet = Array.isArray(torrentMagnet)
    ? torrentMagnet[0]
    : torrentMagnet;
  const packMagnet = useMemo(() => {
    if (!rawMagnet) return undefined;
    try {
      return decodeURIComponent(rawMagnet);
    } catch {
      return rawMagnet;
    }
  }, [rawMagnet]);

  const { data: movie } = useMovieDetailsQuery(mediaType, tmdbId);
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );
  const [loadingEpisode, setLoadingEpisode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const searching = searchQuery.trim().length > 0;
  const seasons = useMemo(
    () => seasonsWith(showSeasonNumbers(movie), season),
    [movie, season],
  );
  const {
    data: activeEpisodes,
    isLoading,
    isError,
  } = useSeasonEpisodesQuery(tmdbId, season);
  const allSeasons = useAllSeasonEpisodes(tmdbId, seasons, searching);
  const episodes = searching ? allSeasons.episodes : activeEpisodes;
  const listLoading = searching ? allSeasons.isLoading : isLoading;
  const [sortBy, setSortBy] = useState<SortKey>("episode");
  const [status, setStatus] = useState<EpisodeStatusFilter>("all");
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const episodesRef = useRef<SeasonEpisodesSectionHandle>(null);
  const [episodeCount, setEpisodeCount] = useState(0);
  const getScrollY = useCallback(() => scrollY.current, []);
  const scrollToY = useCallback((y: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y, animated });
  }, []);

  // 1) Play a local download of this exact episode (offline).
  // 2) Arrived via the chevron on a season pack row: stream the pack's file
  //    for the tapped episode.
  // 3) Auto-pick the best source; falls back to the targeted Sources screen.
  return {
    season,
    packHash,
    packMagnet,
    movie,
    episodes,
    isLoading,
    listLoading,
    searching,
    isError,
    preferredQuality,
    loadingEpisode,
    setLoadingEpisode,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    status,
    setStatus,
    insets,
    scrollRef,
    scrollY,
    episodesRef,
    episodeCount,
    setEpisodeCount,
    getScrollY,
    scrollToY,
  };
};
