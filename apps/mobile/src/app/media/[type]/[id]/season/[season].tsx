import { useLocalSearchParams } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, StatusBar, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import {
  useMovieDetailsQuery,
  useSeasonEpisodesQuery,
} from "@/features/discover/services/queries";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { EpisodesSearchToolbar } from "@/features/media/components/EpisodesSearchToolbar";
import {
  type EpisodeStatusFilter,
  SeasonEpisodesSection,
  type SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import {
  findFileForEpisode,
  probeTorrentFiles,
} from "@/features/media/services/packFiles";
import { findLocalEpisodeDownload } from "@/features/media/services/pickSource/nextEpisode";
import { playEpisode } from "@/features/media/services/pickSource/playActions";
import { pushToPlayer } from "@/features/media/services/pickSource/routeBuilder";
import { hasAired } from "@/features/media/utils/release";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { router } from "@/lib/navigation";
import { ensureTorrentDaemon } from "@/services/daemon";
import { magnetFromHash } from "@/services/torrents/magnet";
import type { MediaType, MovieTorrent, TvEpisode } from "@/types/movie";

const EpisodeSeasonScreen = () => {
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
  const {
    data: episodes,
    isLoading,
    isError,
  } = useSeasonEpisodesQuery(tmdbId, season);
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );
  const [loadingEpisode, setLoadingEpisode] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("episode");
  const [status, setStatus] = useState<EpisodeStatusFilter>("all");
  const insets = useSafeAreaInsets();

  // 1) Play a local download of this exact episode (offline).
  // 2) Arrived via the chevron on a season pack row: stream the pack's file
  //    for the tapped episode.
  // 3) Auto-pick the best source; falls back to the targeted Sources screen.
  const handlePlay = async (episode: TvEpisode) => {
    if (!movie) return;
    if (!hasAired(episode.airDate)) return;
    const seasonNum = episode.seasonNumber ?? season;

    const local = findLocalEpisodeDownload(
      movie,
      seasonNum,
      episode.episodeNumber,
      useAppStore.getState().downloads,
    );
    if (local) {
      pushToPlayer(movie, {
        mode: "local",
        downloadId: local.id,
        season: seasonNum,
        episode: episode.episodeNumber,
      });
      return;
    }

    if (packHash) {
      setLoadingEpisode(episode.episodeNumber);
      try {
        await ensureTorrentDaemon();
        const torrent: MovieTorrent = {
          url: "",
          hash: packHash,
          magnet: packMagnet,
          quality: "",
          type: "season",
          seeds: 0,
          peers: 0,
          size: "",
          size_bytes: 0,
          date_uploaded: "",
          date_uploaded_unix: 0,
          kind: "season",
          season,
        };
        const files = await probeTorrentFiles(torrent, movie.title);
        const file = findFileForEpisode(files, season, episode.episodeNumber);
        if (file) {
          const magnet =
            torrent.magnet ?? magnetFromHash(torrent.hash, movie.title);
          router.push({
            pathname: "/player/[type]/[id]",
            params: {
              type: movie.mediaType,
              id: movie.tmdbId,
              mode: "stream",
              magnet: encodeURIComponent(magnet),
              hash: torrent.hash,
              fileIndex: String(file.index),
              season: String(season),
              episode: String(episode.episodeNumber),
            },
          });
          return;
        }
      } catch (error) {
        console.error("Failed to stream episode from pack:", error);
      } finally {
        setLoadingEpisode(null);
      }
    }

    await playEpisode(movie, seasonNum, episode.episodeNumber, {
      preferredQuality,
      onLoading: (loading) =>
        setLoadingEpisode(loading ? episode.episodeNumber : null),
    });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      // A style, not only the class: Uniwind does not style this component, and
      // the list inside an auto-height box measured 0 and drew nothing.
      style={{ flex: 1 }}
      className="bg-background"
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Header. The title block sets its own height: the subtitle was being
          drawn under the search bar below it. */}
      <View className="flex-row items-center px-4 py-3 gap-3 border-b border-border/40 bg-background">
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          className="size-10 bg-muted items-center justify-center rounded-md border border-border/10"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </HelpTouchable>
        <View className="flex-1 justify-center">
          {movie?.title ? (
            <Text
              className="text-foreground font-bold text-[17px] leading-[24px]"
              numberOfLines={1}
            >
              {movie.title}
            </Text>
          ) : (
            <Skeleton className="h-[18px] w-32 rounded-md" />
          )}
          <Text
            className="text-muted-foreground text-[13px] leading-[18px]"
            numberOfLines={1}
          >
            Season {season}
          </Text>
        </View>
      </View>

      {isLoading ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 12,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
          }}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
        >
          <EpisodesSearchToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            status={status}
            onStatusChange={setStatus}
          />
          <SeasonEpisodesSection
            movie={movie ?? null}
            season={season}
            episodes={undefined}
            isLoading
            loadingEpisode={null}
            onPlayEpisode={() => {}}
            searchQuery={searchQuery}
            sortBy={sortBy}
            status={status}
          />
        </ScrollView>
      ) : isError || !episodes || episodes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 gap-2">
          <Text className="text-foreground font-bold text-[17px] leading-[24px]">
            No episode info
          </Text>
          <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
            TMDB didn't return episode metadata for Season {season}. The Sources
            screen still lists this season's torrents.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 12,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          <EpisodesSearchToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            status={status}
            onStatusChange={setStatus}
          />
          <SeasonEpisodesSection
            movie={movie ?? null}
            season={season}
            episodes={episodes}
            isLoading={false}
            loadingEpisode={loadingEpisode}
            onPlayEpisode={(episode) => handlePlay(episode)}
            searchQuery={searchQuery}
            sortBy={sortBy}
            status={status}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default EpisodeSeasonScreen;
