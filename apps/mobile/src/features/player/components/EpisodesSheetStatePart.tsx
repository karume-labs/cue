import type {
  BottomSheetBackdropProps,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import { useSeasonEpisodesQuery } from "@/features/discover/services/queries";
import type {
  EpisodeStatusFilter,
  SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import { useAllSeasonEpisodes } from "@/features/media/hooks/use-all-season-episodes";
import { showSeasonNumbers } from "@/features/media/utils/show-seasons";
import type { EpisodesSheetProps } from "@/features/player/components/episodes-sheet-props";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import type { TvEpisode } from "@/types/movie";

export const EpisodesSheetStatePart = (props: EpisodesSheetProps) => {
  const { movie, initialSeason } = props;
  const [activeSeason, setActiveSeason] = useState(initialSeason);
  const seasons = useMemo(() => {
    const known = showSeasonNumbers(movie);
    return known.length > 0 ? known : [initialSeason];
  }, [movie, initialSeason]);
  const [searchQuery, setSearchQuery] = useState("");
  const searching = searchQuery.trim().length > 0;
  const { data: activeEpisodes, isLoading: activeLoading } =
    useSeasonEpisodesQuery(movie.tmdbId, activeSeason);
  const allSeasons = useAllSeasonEpisodes(movie.tmdbId, seasons, searching);
  const episodes = searching ? allSeasons.episodes : activeEpisodes;
  const isLoading = searching ? allSeasons.isLoading : activeLoading;
  const [sortBy, setSortBy] = useState<SortKey>("episode");
  const [status, setStatus] = useState<EpisodeStatusFilter>("all");
  // The episode whose source is being resolved, so its row shows a spinner
  // and a second tap does not start a second switch.
  const [picking, setPicking] = useState<string | null>(null);
  const watchHistory = useAppStore((store) => store.watchHistory);
  const setWatched = useAppStore((store) => store.setWatched);
  const preferredQuality = useAppStore(
    (store) => store.settings.preferredQuality ?? "720p",
  );
  const mediaId = `${movie.mediaType}:${movie.tmdbId}`;
  const [actionEpisode, setActionEpisode] = useState<TvEpisode | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);
  const [downloadingEpisode, setDownloadingEpisode] = useState<string | null>(
    null,
  );
  const [scrubbing, setScrubbing] = useState(false);
  const [railTop, setRailTop] = useState<number | null>(null);
  const insets = useSafeAreaInsets();
  const sheetScrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const scrollY = useRef(0);

  const overlayId = useId();
  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  // The last episode row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const snapPoints = useSheetSnapPoints("75%");
  // The active season chip stays in view while the row scrolls; the 24
  // matches the row's side padding so the pinned chip keeps its margin.
  const stickySeasons = useStickyActiveList("horizontal", {
    inset: 24,
    surface: "popover",
  });

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );
  return {
    activeSeason,
    setActiveSeason,
    seasons,
    searching,
    episodes,
    isLoading,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    status,
    setStatus,
    picking,
    setPicking,
    watchHistory,
    setWatched,
    preferredQuality,
    mediaId,
    actionEpisode,
    setActionEpisode,
    actionsSheetRef,
    downloadingEpisode,
    setDownloadingEpisode,
    scrubbing,
    setScrubbing,
    railTop,
    setRailTop,
    insets,
    sheetScrollRef,
    scrollY,
    overlayId,
    sheetBottom,
    snapPoints,
    stickySeasons,
    renderBackdrop,
  };
};

export const useEpisodesSheetStatePart = EpisodesSheetStatePart;
