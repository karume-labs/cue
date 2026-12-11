import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "@/components/ui/text";
import { useSeasonEpisodesQuery } from "@/features/discover/services/queries";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import type { SortKey } from "@/features/media/components/SeasonEpisodesSection";
import { watchKeyFor } from "@/features/media/services/pickSource/nextEpisode";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { BORDER, POPOVER, PRIMARY } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlayGate";
import type { Movie, TvEpisode } from "@/types/movie";

interface EpisodesSheetProps {
  movie: Movie;
  initialSeason: number;
  onSelect: (season: number, episode: number) => void;
}

// In-player episode switcher for shows: pick a season, then tap an episode to
// jump straight to it. The rows are plain views, not a virtualized list: a
// FlashList cannot measure itself inside this scrolling sheet, and the rows it
// failed to draw were the options that did nothing when tapped.
const EpisodesSheet = forwardRef<BottomSheetModal, EpisodesSheetProps>(
  ({ movie, initialSeason, onSelect }: EpisodesSheetProps, ref) => {
    const [activeSeason, setActiveSeason] = useState(initialSeason);
    const { data: episodes, isLoading } = useSeasonEpisodesQuery(
      movie.tmdbId,
      activeSeason,
    );

    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState<SortKey>("episode");
    // The episode whose source is being resolved, so its row shows a spinner
    // and a second tap does not start a second switch.
    const [picking, setPicking] = useState<number | null>(null);
    const watchHistory = useAppStore((store) => store.watchHistory);
    const mediaId = `${movie.mediaType}:${movie.tmdbId}`;

    const cycleSortBy = () => {
      setSortBy((prev) => {
        const keys: SortKey[] = ["episode", "rating", "date"];
        const idx = keys.indexOf(prev);
        return keys[(idx + 1) % keys.length];
      });
    };

    const overlayId = useId();
    // A sheet that is open when its screen goes away must not leave a mark.
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    const snapPoints = useMemo(() => ["75%"], []);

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

    const seasonCount = useMemo(() => {
      const tmdb = movie.numberOfSeasons ?? 0;
      const fromTorrents =
        tmdb > 0
          ? Math.max(
              0,
              ...(movie.torrents ?? [])
                .map((torrent) => torrent.season)
                .filter(
                  (season): season is number =>
                    season != null && season > 0 && season <= tmdb,
                ),
            )
          : Math.max(
              0,
              ...(movie.torrents ?? [])
                .map((torrent) => torrent.season)
                .filter((season): season is number => season != null),
            );
      return Math.max(tmdb, fromTorrents);
    }, [movie]);

    const seasons =
      seasonCount > 0
        ? Array.from({ length: seasonCount }, (_, index) => index + 1)
        : [initialSeason];

    // Search and sort run on the loaded rows, in memory and off the render of
    // the video: the player keeps playing while the list changes.
    const rows = useMemo(() => {
      if (!episodes) return [];
      let result = [...episodes];
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        result = result.filter(
          (ep) =>
            ep.name?.toLowerCase().includes(q) ||
            String(ep.episodeNumber).includes(q),
        );
      }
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

    const progressFor = (episode: TvEpisode): number | undefined => {
      const entry =
        watchHistory[watchKeyFor(mediaId, activeSeason, episode.episodeNumber)];
      if (!entry?.currentTime) return undefined;
      const runtime =
        (episode.runtime > 0 ? episode.runtime : (movie.runtime ?? 0)) * 60;
      if (runtime <= 0) return undefined;
      return Math.min(100, (entry.currentTime / runtime) * 100);
    };

    const isWatched = (episode: TvEpisode): boolean => {
      const entry =
        watchHistory[watchKeyFor(mediaId, activeSeason, episode.episodeNumber)];
      if (!entry) return false;
      if (entry.watched) return true;
      const runtime =
        (episode.runtime > 0 ? episode.runtime : (movie.runtime ?? 0)) * 60;
      return runtime > 0 && entry.currentTime / runtime >= 0.95;
    };

    const pick = (episode: TvEpisode) => {
      if (picking != null) return;
      setPicking(episode.episodeNumber);
      // The parent swaps the source; the sheet closes right away so the video
      // stays visible and its spinner says the switch is in progress.
      onSelect(episode.seasonNumber ?? activeSeason, episode.episodeNumber);
      setTimeout(() => setPicking(null), 1200);
    };

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: POPOVER /* --color-popover */ }}
        handleIndicatorStyle={{
          backgroundColor: BORDER /* --color-border */,
        }}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
      >
        <BottomSheetView style={{ flex: 1 }}>
          {/* The sheet's own scroll view kept the taps, so an episode row
              never saw them. A plain ScrollView passes them on. */}
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            <Text variant="headline" className="text-foreground mb-4 px-6">
              Episodes
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-3"
              contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
            >
              {seasons.map((seasonNum) => {
                const selected = seasonNum === activeSeason;
                return (
                  <TouchableOpacity
                    key={seasonNum}
                    onPress={() => {
                      setActiveSeason(seasonNum);
                      setSearchQuery("");
                    }}
                    accessibilityLabel={`Season ${seasonNum}`}
                    accessibilityState={selected ? { selected: true } : {}}
                    activeOpacity={0.7}
                    className={`min-h-9 px-4 justify-center rounded-xs border ${selected ? "bg-primary border-primary" : "bg-muted border-border"}`}
                  >
                    <Text
                      className={`text-[15px] leading-[22px] font-semibold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
                    >
                      {seasonNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {episodes && episodes.length > 0 && (
              <EpisodesSearchToolbar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortBy={sortBy}
                onSortChange={cycleSortBy}
              />
            )}

            {isLoading ? (
              <View className="items-center py-10">
                <ActivityIndicator color={PRIMARY} />
                <Text className="text-muted-foreground text-[13px] leading-[18px] mt-3">
                  Loading episodes…
                </Text>
              </View>
            ) : rows.length === 0 ? (
              <View className="items-center px-8 py-10 gap-2">
                <Text className="text-foreground font-bold text-[17px] leading-[24px]">
                  {searchQuery ? "No matching episodes" : "No episode info"}
                </Text>
                <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
                  {searchQuery
                    ? `Nothing matches "${searchQuery}". Clear the search to see the season.`
                    : `TMDB did not return episodes for Season ${activeSeason}. You can still pick a source from the full list.`}
                </Text>
              </View>
            ) : (
              <View className="px-5">
                {rows.map((episode) => (
                  <EpisodeRow
                    key={String(episode.id)}
                    episode={episode}
                    loading={picking === episode.episodeNumber}
                    progress={progressFor(episode)}
                    watched={isWatched(episode)}
                    onPlay={() => pick(episode)}
                  />
                ))}
              </View>
            )}
          </ScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

EpisodesSheet.displayName = "EpisodesSheet";

export default EpisodesSheet;
