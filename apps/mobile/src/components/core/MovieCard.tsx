import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Bookmark, CheckCircle, Download, Play, X } from "lucide-react-native";
import { memo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { episodeLabel } from "@/features/clips/groupByMedia";
import CueBadge, { NewEpisodeBadge } from "@/features/cues/CueBadge";
import { isNewEpisode } from "@/features/cues/newEpisode";
import { useCueMenu } from "@/features/cues/useCueMenu";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import {
  findLocalEpisodeDownload,
  watchKeyFor,
} from "@/features/media/services/pickSource/nextEpisode";
import {
  playEpisode,
  playMovie,
} from "@/features/media/services/pickSource/playActions";
import {
  openSources,
  pushToPlayer,
} from "@/features/media/services/pickSource/routeBuilder";
import { toast } from "@/features/shared/store/toastStore";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { BACKGROUND, PRIMARY } from "@/lib/colors";
import {
  CONTINUE_WATCHING_MAX_PERCENT,
  CONTINUE_WATCHING_MIN_PERCENT,
} from "@/lib/constants";
import { router } from "@/lib/navigation";
import { useThemeColors } from "@/lib/useThemeColors";
import type { Movie } from "@/types/movie";

interface ResumeTarget {
  season: number;
  episode: number;
}

interface MovieCardProps {
  movie: Movie;
  onPress?: () => void;
  /** True for a title Cueed by hand: draws the "Cue" label. */
  isCue?: boolean;
  /** For in-progress shows: the exact episode to resume directly. */
  resumeTarget?: ResumeTarget;
  /** Shows the episode label and watched percent, used by Continue Watching cards. */
  showResumeInfo?: boolean;
  /** Shows a remove button, used by the Continue Watching rows. */
  onRemove?: () => void;
}

// The card is a fixed 2:3 poster. A height in pixels is passed where the
// skeleton sits inside a scrolling container, because `aspect-2/3` collapses
// to a thin strip there and the rows pile up at the top of the screen.
export const SkeletonCard = ({ height }: { height?: number }) => {
  return (
    <View className="w-full" style={height ? { height } : undefined}>
      <Skeleton
        className={`w-full rounded-md ${height ? "" : "aspect-2/3"}`}
        style={height ? { height } : undefined}
      />
      {/* Same inner layout as the loaded card: bookmark, title lines,
          year + rating, and the two quick-action buttons at the bottom. */}
      <View
        pointerEvents="none"
        className="absolute top-2.5 right-2.5 size-9 rounded-md bg-background/25"
      />
      <View
        pointerEvents="none"
        className="absolute inset-0 justify-end px-3 pb-3 gap-1.5"
      >
        <View className="gap-1">
          <View className="h-[14px] w-4/5 rounded-md bg-background/25" />
          <View className="h-[14px] w-3/5 rounded-md bg-background/25" />
        </View>
        <View className="flex-row items-center justify-between">
          <View className="h-[18px] w-10 rounded-md bg-background/25" />
          <View className="h-6 w-11 rounded-md bg-background/25" />
        </View>
        <View className="flex-row gap-2 mt-0.5">
          <View className="h-9 flex-1 rounded-md bg-background/25" />
          <View className="h-9 flex-[1.5] rounded-md bg-background/25" />
        </View>
      </View>
    </View>
  );
};

const MovieCard = ({
  movie,
  onPress,
  resumeTarget,
  showResumeInfo,
  isCue,
  onRemove,
}: MovieCardProps) => {
  const colors = useThemeColors();
  const openPickMenu = useCueMenu();
  // A show card reads the episode it resumes, not the show-level mirror, so
  // the bar matches the episode the Play button opens.
  const progressKey =
    resumeTarget && movie.mediaType === "tv"
      ? watchKeyFor(movie.id, resumeTarget.season, resumeTarget.episode)
      : movie.id;
  // One narrow selector per slice: a download progress tick now re-renders
  // only the card for that download, not every card in every row. The strings
  // keep the value primitive so unrelated updates compare equal.
  const toggleBookmark = useAppStore((state) => state.toggleBookmark);
  const preferredQuality = useAppStore(
    (state) => state.settings.preferredQuality ?? "720p",
  );
  const isBookmarked = useAppStore((state) =>
    state.bookmarks.some((b) => b.id === movie.id),
  );
  const completeDownloadId = useAppStore((state) => {
    for (const key in state.downloads) {
      const download = state.downloads[key];
      if (download.movie.id === movie.id && download.state === "complete") {
        return download.id;
      }
    }
    return null;
  });
  const activeDownloadView = useAppStore((state) => {
    let pausedProgress: number | null = null;
    for (const key in state.downloads) {
      const download = state.downloads[key];
      if (download.movie.id !== movie.id) continue;
      if (download.state === "downloading" || download.state === "queued") {
        return `${download.state}:${download.progress}`;
      }
      if (download.state === "paused" && pausedProgress == null) {
        pausedProgress = download.progress;
      }
    }
    return pausedProgress != null ? `paused:${pausedProgress}` : "";
  });
  const currentTime = useAppStore(
    (state) => state.watchHistory[progressKey]?.currentTime || 0,
  );
  // Spinner on Watch/Resume while an episode source is still being resolved.
  const [isResolving, setIsResolving] = useState(false);
  const resolvingRef = useRef(false);
  // Narrow cards (for example the 132 px Explore row) keep only the year next
  // to the rating, so the rating badge is never pushed off the card edge.
  const [cardWidth, setCardWidth] = useState(0);
  const showRuntime = movie.runtime > 0 && cardWidth >= 168;
  const newEpisode = isNewEpisode(movie);
  const hasTopLeftBadge = Boolean(isCue || newEpisode);

  const isOffline = completeDownloadId != null;
  const isBusyDownloading = activeDownloadView.length > 0;
  const downloadProgress = isBusyDownloading
    ? Number(activeDownloadView.split(":")[1])
    : undefined;
  // TV records without a runtime use the same 45-minute episode fallback as
  // Continue Watching, so their progress bar still shows.
  const duration =
    movie.runtime > 0
      ? movie.runtime * 60
      : movie.mediaType === "tv"
        ? 45 * 60
        : 0;
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const resumeEpisode =
    resumeTarget && movie.mediaType === "tv"
      ? episodeLabel(resumeTarget.season, resumeTarget.episode)
      : null;
  const resumeInfo = showResumeInfo
    ? [resumeEpisode, `${Math.round(progress)}% watched`]
        .filter(Boolean)
        .join(" · ")
    : null;
  const releaseYear = movie.year ? movie.year.toString() : "";

  const isInProgress =
    progress > CONTINUE_WATCHING_MIN_PERCENT &&
    progress < CONTINUE_WATCHING_MAX_PERCENT;
  const isWatched = progress >= CONTINUE_WATCHING_MAX_PERCENT;
  const coverUri = movie.medium_cover_image;

  const openDetail = () => {
    onPress?.();
    router.push(`/media/${movie.mediaType}/${movie.tmdbId}`);
  };

  const playLocal = () => {
    if (!completeDownloadId) return;
    router.push({
      pathname: "/player/[type]/[id]",
      params: {
        type: movie.mediaType,
        id: movie.tmdbId,
        mode: "local",
        downloadId: completeDownloadId,
      },
    });
  };

  const handleResumeEpisode = async () => {
    if (!resumeTarget || movie.mediaType !== "tv") return;
    if (resolvingRef.current) return;
    const { season, episode } = resumeTarget;
    const downloads = useAppStore.getState().downloads;
    const local = findLocalEpisodeDownload(movie, season, episode, downloads);
    if (local) {
      pushToPlayer(movie, {
        mode: "local",
        downloadId: local.id,
        season,
        episode,
      });
      return;
    }
    resolvingRef.current = true;
    setIsResolving(true);
    try {
      await playEpisode(movie, season, episode, {
        preferredQuality,
        resume: true,
      });
    } finally {
      resolvingRef.current = false;
      setIsResolving(false);
    }
  };

  const handleWatch = () => {
    if (resumeTarget && movie.mediaType === "tv") {
      handleResumeEpisode();
      return;
    }
    if (isOffline) {
      playLocal();
      return;
    }
    if (isInProgress) {
      // In-progress movies resume straight into the player, which seeks to the
      // saved position automatically.
      playMovie(movie, preferredQuality, true);
      return;
    }
    openSources(movie, "stream");
  };

  const handleDownload = () => {
    if (isOffline) {
      playLocal();
      return;
    }
    openSources(movie, "download");
  };

  const handleToggleBookmark = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const saved = useAppStore
      .getState()
      .bookmarks.some((item) => item.id === movie.id);
    toggleBookmark(movie);
    toast(
      saved ? "Removed from your library" : "Added to your library",
      saved ? "info" : "success",
      { label: "Undo", onPress: () => toggleBookmark(movie) },
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={openDetail}
      onLongPress={
        isCue
          ? () => openPickMenu(movie.title, movie.mediaType, movie.tmdbId)
          : undefined
      }
      delayLongPress={400}
      className="w-full"
    >
      <ImageBackground
        source={coverUri ? { uri: coverUri } : undefined}
        className="w-full aspect-2/3 rounded-md overflow-hidden justify-end bg-muted"
        resizeMode="cover"
        onLayout={(event) => {
          const nextWidth = event.nativeEvent.layout.width;
          setCardWidth((current) =>
            current === nextWidth ? current : nextWidth,
          );
        }}
      >
        {hasTopLeftBadge && (
          <View
            className={`absolute ${onRemove ? "top-12" : "top-2.5"} left-2.5 z-10 flex-row flex-wrap gap-1 max-w-[80%]`}
          >
            {isCue && <CueBadge />}
            {newEpisode && <NewEpisodeBadge />}
          </View>
        )}
        {onRemove && (
          <HelpTouchable
            help={HELP.continueRemove}
            onPress={(event) => {
              event.stopPropagation?.();
              onRemove();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${movie.title} from Continue Watching`}
            className="absolute top-2.5 left-2.5 z-20 size-9 rounded-md items-center justify-center border bg-black/40 border-border/20"
          >
            <Icon as={X} size={16} className="text-white" />
          </HelpTouchable>
        )}
        {/* Gradient scrim - must use native LinearGradient, so raw hex values needed */}
        <LinearGradient
          colors={["transparent", `${BACKGROUND}CC`, BACKGROUND]}
          locations={[0, 0.5, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "60%",
          }}
        />

        {/* Watched badge */}
        {isWatched && (
          <View
            className={`absolute ${onRemove ? "top-14" : hasTopLeftBadge ? "top-12" : "top-2.5"} left-2.5 size-6 rounded-md bg-black/40 border border-border/20 items-center justify-center`}
          >
            <Icon
              as={CheckCircle}
              size={13}
              className="text-primary fill-primary"
            />
          </View>
        )}

        {/* Favorite - top right */}
        <HelpTouchable
          help={HELP.movieBookmark(isBookmarked)}
          accessibilityRole="button"
          onPress={handleToggleBookmark}
          activeOpacity={0.7}
          className={`absolute top-2.5 right-2.5 size-9 rounded-md items-center justify-center border ${isBookmarked ? "bg-primary/20 border-primary/40" : "bg-black/40 border-border/20"}`}
        >
          <Icon
            as={Bookmark}
            size={16}
            className={
              isBookmarked ? "text-primary fill-primary" : "text-white"
            }
          />
        </HelpTouchable>

        {/* Content */}
        <View className="px-3 pb-3 gap-1.5">
          {resumeInfo ? (
            <View className="self-start rounded-sm bg-black/55 px-1.5 py-0.5">
              <Text
                numberOfLines={1}
                className="text-white text-[11px] leading-[15px] font-semibold"
              >
                {resumeInfo}
              </Text>
            </View>
          ) : null}
          <Text
            className="text-white font-semibold text-[13px] leading-[18px]"
            style={{
              height: 36,
              // textShadow* are native-only style props, no class equivalent
              textShadowColor: BACKGROUND, // --color-background
              textShadowRadius: 8,
              textShadowOffset: { width: 0, height: 2 },
            }}
            numberOfLines={2}
          >
            {movie.title}
          </Text>

          <View className="flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 text-white/80 text-[13px] leading-[18px] font-medium"
            >
              {releaseYear}
              {showRuntime && (
                <>
                  {releaseYear ? (
                    <Text className="text-white/40 text-[13px] leading-[18px]">
                      {" • "}
                    </Text>
                  ) : null}
                  <Text className="text-foreground/80 text-[13px] leading-[18px] font-medium">
                    {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                  </Text>
                </>
              )}
            </Text>
            <RatingBadge rating={movie.rating} />
          </View>

          {/* Quick actions: icon only, so narrow cards never cut a label. */}
          <View className="flex-row gap-2 mt-0.5">
            {isBusyDownloading ? (
              <View
                accessible
                accessibilityLabel={`Downloading ${Math.round((downloadProgress ?? 0) * 100)}%`}
                className="h-9 flex-1 flex-row items-center justify-center bg-muted rounded-md"
              >
                <ActivityIndicator size="small" color={PRIMARY} />
              </View>
            ) : (
              <HelpTouchable
                help={HELP.movieDownload(isOffline)}
                onPress={handleDownload}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={isOffline ? "Saved" : "Download"}
                className="h-9 flex-1 items-center justify-center bg-muted rounded-md"
              >
                <Icon
                  as={isOffline ? CheckCircle : Download}
                  size={16}
                  className={
                    isOffline ? "text-primary fill-primary" : "text-foreground"
                  }
                />
              </HelpTouchable>
            )}
            <HelpTouchable
              help={HELP.movieWatch({
                isResolving,
                isOffline,
                isResume: Boolean(
                  (resumeTarget && movie.mediaType === "tv") || isInProgress,
                ),
              })}
              onPress={handleWatch}
              disabled={isResolving}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                isResolving
                  ? "Loading"
                  : isOffline
                    ? "Play"
                    : (resumeTarget && movie.mediaType === "tv") || isInProgress
                      ? "Resume"
                      : "Watch"
              }
              className="h-9 flex-[1.5] items-center justify-center bg-primary rounded-md"
            >
              {isResolving ? (
                <ActivityIndicator
                  size="small"
                  color={colors.primaryForeground}
                />
              ) : (
                <Icon
                  as={Play}
                  size={16}
                  className="text-primary-foreground fill-primary-foreground"
                />
              )}
            </HelpTouchable>
          </View>

          {isInProgress && (
            <View className="h-0.5 bg-primary/20 rounded-md mt-0.5">
              <View
                className="h-full bg-primary rounded-md"
                style={{ width: `${progress}%` }}
              />
            </View>
          )}
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
};

// The card takes only props and narrow store slices, so a parent list re-render
// with the same props does not walk every poster again.
export default memo(MovieCard);
