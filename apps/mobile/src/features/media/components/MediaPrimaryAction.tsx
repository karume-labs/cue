import { router } from "expo-router";
import { CalendarClock, Download, Pause, Play } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { isUnreleased, releaseLabel } from "@/features/media/utils/release";
import type { DownloadState } from "@/features/shared/store/types";
import { FOREGROUND } from "@/lib/colors";
import { CONTINUE_WATCHING_MIN_PERCENT } from "@/lib/constants";
import { DownloadService } from "@/services/downloads/DownloadManager";
import type { Movie } from "@/types/movie";

interface MediaPrimaryActionProps {
  movie: Movie;
  activeDownload?: DownloadState;
  pausedDownload?: DownloadState;
  completeDownloads: DownloadState[];
  progress: number;
  isPlayLoading?: boolean;
  isDownloadLoading?: boolean;
  playLabel?: string;
  /** True when the next episode has not aired yet. */
  playDisabled?: boolean;
  onPrimaryPlay: () => void;
  onDownloadPress: () => void;
}

const ActiveDownloadView = ({ download }: { download: DownloadState }) => (
  <View className="flex-1">
    <View className="flex-row justify-between mb-2">
      <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
        {download.state === "queued" ? "Queued..." : "Downloading..."}
      </Text>
      <Text className="text-[13px] leading-[18px] text-muted-foreground">
        {(download.speed / 1000000).toFixed(1)} MB/s
      </Text>
    </View>
    <View className="h-1 w-full bg-muted rounded-full overflow-hidden mb-3">
      <View
        className="h-full bg-primary rounded-full"
        style={{ width: `${download.progress * 100}%` }}
      />
    </View>
    <TouchableOpacity
      onPress={() => DownloadService.pauseDownload(download.id)}
      className="h-12 flex-row items-center justify-center gap-2 bg-muted rounded-md"
    >
      <Icon as={Pause} size={18} className="text-foreground" />
      <Text className="text-foreground font-bold">Pause</Text>
    </TouchableOpacity>
  </View>
);

const PausedDownloadView = ({ download }: { download: DownloadState }) => (
  <View className="flex-1">
    <View className="flex-row justify-between mb-2">
      <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
        Paused
      </Text>
      <Text className="text-[13px] leading-[18px] text-muted-foreground">
        {(download.progress * 100).toFixed(0)}%
      </Text>
    </View>
    <View className="h-1 w-full bg-muted rounded-full overflow-hidden mb-3">
      <View
        className="h-full bg-muted-foreground/50 rounded-full"
        style={{ width: `${download.progress * 100}%` }}
      />
    </View>
    <TouchableOpacity
      onPress={() => DownloadService.resumeDownload(download.id)}
      className="h-12 flex-row items-center justify-center gap-2 bg-primary rounded-md"
    >
      <Icon
        as={Play}
        size={18}
        className="text-primary-foreground fill-primary-foreground"
      />
      <Text className="text-primary-foreground font-bold">Resume</Text>
    </TouchableOpacity>
  </View>
);

// The big action row: shows live download state, a local-play button when the
// title is stored on device, or Watch Now / Download otherwise.
export const MediaPrimaryAction = ({
  movie,
  activeDownload,
  pausedDownload,
  completeDownloads,
  progress,
  isPlayLoading,
  isDownloadLoading,
  playLabel,
  playDisabled,
  onPrimaryPlay,
  onDownloadPress,
}: MediaPrimaryActionProps) => {
  // A title that is not out yet has nothing to play or download: the seat is
  // taken by the release date instead of a button that cannot work.
  if (isUnreleased(movie)) {
    return (
      <View className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-md border border-border/60 bg-muted/40 px-4">
        <Icon as={CalendarClock} size={20} className="text-muted-foreground" />
        <Text className="text-muted-foreground text-[15px] leading-[22px] font-semibold">
          {releaseLabel(movie)}
        </Text>
      </View>
    );
  }

  if (activeDownload) return <ActiveDownloadView download={activeDownload} />;

  if (pausedDownload) return <PausedDownloadView download={pausedDownload} />;

  if (completeDownloads.length > 0) {
    return (
      <TouchableOpacity
        className="h-12 flex-1 flex-row items-center justify-center gap-2 bg-primary rounded-md"
        disabled={isPlayLoading}
        onPress={() =>
          router.push({
            pathname: "/player/[type]/[id]",
            params: {
              type: movie.mediaType,
              id: movie.tmdbId,
              mode: "local",
              downloadId: completeDownloads[0].id,
            },
          })
        }
      >
        <Icon
          as={Play}
          size={20}
          className="text-primary-foreground fill-primary-foreground"
        />
        <Text className="text-primary-foreground font-bold text-[17px] leading-[24px]">
          {progress > CONTINUE_WATCHING_MIN_PERCENT
            ? "Continue Watching"
            : "Play"}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View className="flex-1 flex-row gap-3">
      <TouchableOpacity
        onPress={onDownloadPress}
        disabled={isPlayLoading || isDownloadLoading}
        className="h-12 flex-1 flex-row items-center justify-center gap-2 bg-muted rounded-md"
      >
        {isDownloadLoading ? (
          <ActivityIndicator size="small" color={FOREGROUND} />
        ) : (
          <Icon as={Download} size={20} className="text-foreground" />
        )}
        <Text className="text-foreground font-bold text-[17px] leading-[24px]">
          Download
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={playDisabled ? undefined : onPrimaryPlay}
        disabled={isPlayLoading || isDownloadLoading || playDisabled}
        className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-md ${playDisabled ? "bg-muted" : "bg-primary"}`}
      >
        {isPlayLoading ? (
          <ActivityIndicator size="small" color={FOREGROUND} />
        ) : (
          <Icon
            as={playDisabled ? CalendarClock : Play}
            size={20}
            className={
              playDisabled
                ? "text-muted-foreground"
                : "text-primary-foreground fill-primary-foreground"
            }
          />
        )}
        <Text
          className={`font-bold text-[17px] leading-[24px] ${playDisabled ? "text-muted-foreground" : "text-primary-foreground"}`}
        >
          {playLabel ?? "Watch Now"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
