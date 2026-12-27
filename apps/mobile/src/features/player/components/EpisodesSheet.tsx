import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Check } from "lucide-react-native";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useSeasonEpisodesQuery } from "@/features/discover/services/queries";
import { EpisodeActionsSheet } from "@/features/media/components/EpisodeActionsSheet";
import { EpisodeRow } from "@/features/media/components/EpisodeRow";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import {
  EpisodeRowSkeleton,
  type EpisodeStatusFilter,
  type SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import { watchKeyFor } from "@/features/media/services/pickSource/nextEpisode";
import { downloadEpisode } from "@/features/media/services/pickSource/playActions";
import { watchedSeasonsFor } from "@/features/media/utils/watchedSeasons";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { BORDER, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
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
    const [status, setStatus] = useState<EpisodeStatusFilter>("all");
    // The episode whose source is being resolved, so its row shows a spinner
    // and a second tap does not start a second switch.
    const [picking, setPicking] = useState<number | null>(null);
    const watchHistory = useAppStore((store) => store.watchHistory);
    const setWatched = useAppStore((store) => store.setWatched);
    const preferredQuality = useAppStore(
      (store) => store.settings.preferredQuality ?? "720p",
    );
    const mediaId = `${movie.mediaType}:${movie.tmdbId}`;
    const [actionEpisode, setActionEpisode] = useState<TvEpisode | null>(null);
    const actionsSheetRef = useRef<BottomSheetModal>(null);
    const [downloadingEpisode, setDownloadingEpisode] = useState<number | null>(
      null,
    );

    const overlayId = useId();
    // A sheet that is open when its screen goes away must not leave a mark.
    useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

    // The last episode row clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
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

    const watchedSeasons = watchedSeasonsFor({
      mediaId,
      seasons,
      watchHistory,
      episodeRuntimeSeconds: (movie.runtime ?? 0) * 60,
    });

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
      if (status !== "all") {
        result = result.filter((ep) => {
          const entry =
            watchHistory[watchKeyFor(mediaId, activeSeason, ep.episodeNumber)];
          let watched = false;
          if (entry) {
            if (entry.watched) {
              watched = true;
            } else {
              const runtime =
                (ep.runtime > 0 ? ep.runtime : (movie.runtime ?? 0)) * 60;
              watched = runtime > 0 && entry.currentTime / runtime >= 0.95;
            }
          }
          return status === "watched" ? watched : !watched;
        });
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
    }, [
      episodes,
      searchQuery,
      sortBy,
      status,
      watchHistory,
      mediaId,
      activeSeason,
      movie.runtime,
    ]);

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
      <>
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
          {/* The sheet's own scroll view: a plain one grew past the sheet in
            landscape, so the lower episode rows could not be reached. */}
          <BottomSheetScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: sheetBottom }}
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
                const watched = watchedSeasons.includes(seasonNum);
                return (
                  <TouchableOpacity
                    key={seasonNum}
                    onPress={() => {
                      setActiveSeason(seasonNum);
                      setSearchQuery("");
                    }}
                    accessibilityLabel={`Season ${seasonNum}${watched ? ", watched" : ""}`}
                    accessibilityState={selected ? { selected: true } : {}}
                    activeOpacity={0.7}
                    className={`min-h-9 flex-row items-center gap-1.5 px-4 justify-center rounded-xs border ${
                      selected
                        ? "bg-primary border-primary"
                        : watched
                          ? "bg-transparent border-primary"
                          : "bg-muted border-border"
                    }`}
                  >
                    {watched && !selected && (
                      <Icon as={Check} size={13} className="text-primary" />
                    )}
                    <Text
                      className={`text-[15px] leading-[22px] font-semibold ${
                        selected
                          ? "text-primary-foreground"
                          : watched
                            ? "text-primary"
                            : "text-muted-foreground"
                      }`}
                    >
                      {seasonNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {(isLoading || (episodes && episodes.length > 0)) && (
              <View className="px-6">
                <EpisodesSearchToolbar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  status={status}
                  onStatusChange={setStatus}
                />
              </View>
            )}

            {isLoading ? (
              <View className="px-6">
                {[0, 1, 2, 3, 4, 5].map((id) => (
                  <EpisodeRowSkeleton key={`sheet-sk-${id}`} />
                ))}
              </View>
            ) : rows.length === 0 ? (
              <View className="items-center px-6 py-10 gap-2">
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
              <View className="px-6">
                {rows.map((episode) => (
                  <EpisodeRow
                    key={String(episode.id)}
                    episode={episode}
                    loading={picking === episode.episodeNumber}
                    downloading={downloadingEpisode === episode.episodeNumber}
                    progress={progressFor(episode)}
                    watched={isWatched(episode)}
                    onPlay={() => pick(episode)}
                    onMore={() => {
                      setActionEpisode(episode);
                      actionsSheetRef.current?.present();
                    }}
                    onToggleWatched={() => {
                      const next = !isWatched(episode);
                      setWatched(
                        watchKeyFor(
                          mediaId,
                          activeSeason,
                          episode.episodeNumber,
                        ),
                        next,
                        movie,
                        (episode.runtime > 0
                          ? episode.runtime
                          : (movie.runtime ?? 0)) * 60,
                      );
                      toast(
                        next
                          ? `Episode ${episode.episodeNumber} marked watched`
                          : `Episode ${episode.episodeNumber} marked unwatched`,
                        "success",
                      );
                    }}
                  />
                ))}
              </View>
            )}
          </BottomSheetScrollView>
        </BottomSheetModal>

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
              .then((started) => {
                toast(
                  started
                    ? `Downloading episode ${target.episodeNumber}`
                    : "No source found for this episode",
                  started ? "success" : "error",
                );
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
  },
);

EpisodesSheet.displayName = "EpisodesSheet";

export default EpisodesSheet;
