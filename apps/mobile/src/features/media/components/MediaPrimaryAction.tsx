import {
  Bell,
  BellRing,
  CalendarClock,
  Download,
  Pause,
  Play,
} from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { isUnreleased, releaseLabel } from "@/features/media/utils/release";
import type { DownloadState } from "@/features/shared/store/types";
import { PRIMARY } from "@/lib/colors";
import { CONTINUE_WATCHING_MIN_PERCENT } from "@/lib/constants";
import { router } from "@/lib/navigation";
import { useThemeColors } from "@/lib/useThemeColors";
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
  /** True when a release reminder is set for this unreleased title. */
  reminderSet?: boolean;
  onToggleReminder?: () => void;
}

const ActiveDownloadView = ({ download }: { download: DownloadState }) => (
  <View className="flex-1">
    <MediaProgress
      className="mb-3"
      progress={download.progress}
      state={download.state === "queued" ? "queued" : "downloading"}
      speed={download.speed}
      totalBytes={download.totalBytes}
    />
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
    <MediaProgress
      className="mb-3"
      progress={download.progress}
      state="paused"
      totalBytes={download.totalBytes}
    />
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
  reminderSet = false,
  onToggleReminder,
}: MediaPrimaryActionProps) => {
  const colors = useThemeColors();
  // A title that is not out yet has nothing to play or download: the seat is
  // taken by the release date and a reminder button that notifies on release
  // day, instead of a button that cannot work.
  if (isUnreleased(movie)) {
    return (
      <View className="flex-1 gap-3">
        <View className="h-12 flex-row items-center justify-center gap-2 rounded-md border border-border/60 bg-muted/40 px-4">
          <Icon
            as={CalendarClock}
            size={20}
            className="text-muted-foreground"
          />
          <Text
            numberOfLines={1}
            className="text-muted-foreground text-[15px] leading-[22px] font-semibold"
          >
            {releaseLabel(movie)}
          </Text>
        </View>
        {onToggleReminder && (
          <TouchableOpacity
            onPress={onToggleReminder}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={
              reminderSet ? "Remove release reminder" : "Remind me on release"
            }
            className={`h-12 flex-row items-center justify-center gap-2 rounded-md border ${
              reminderSet
                ? "border-primary/40 bg-primary/10"
                : "border-border/60 bg-muted"
            }`}
          >
            <Icon
              as={reminderSet ? BellRing : Bell}
              size={18}
              className={reminderSet ? "text-primary" : "text-foreground"}
            />
            <Text
              className={`text-[15px] leading-[22px] font-bold ${
                reminderSet ? "text-primary" : "text-foreground"
              }`}
            >
              {reminderSet ? "Reminder set" : "Remind me"}
            </Text>
          </TouchableOpacity>
        )}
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
        {isPlayLoading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <>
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
          </>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <View className="flex-1 flex-row gap-3">
      <TouchableOpacity
        onPress={onDownloadPress}
        disabled={isPlayLoading || isDownloadLoading}
        accessibilityRole="button"
        accessibilityLabel="Download"
        accessibilityState={{
          busy: Boolean(isDownloadLoading),
          disabled: Boolean(isPlayLoading || isDownloadLoading),
        }}
        className="h-12 flex-1 flex-row items-center justify-center gap-2 bg-muted rounded-md"
      >
        {isDownloadLoading ? (
          <ActivityIndicator size="small" color={PRIMARY} />
        ) : (
          <>
            <Icon as={Download} size={20} className="text-foreground" />
            <Text className="text-foreground font-bold text-[17px] leading-[24px]">
              Download
            </Text>
          </>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        onPress={playDisabled ? undefined : onPrimaryPlay}
        disabled={isPlayLoading || isDownloadLoading || playDisabled}
        accessibilityRole="button"
        accessibilityLabel={playLabel ?? "Watch Now"}
        accessibilityState={{
          busy: Boolean(isPlayLoading),
          disabled: Boolean(isPlayLoading || isDownloadLoading || playDisabled),
        }}
        className={`h-12 flex-[1.5] flex-row items-center justify-center gap-2 rounded-md ${playDisabled ? "bg-muted" : "bg-primary"}`}
      >
        {isPlayLoading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <>
            <Icon
              as={playDisabled ? CalendarClock : Play}
              size={20}
              className={
                playDisabled
                  ? "text-muted-foreground"
                  : "text-primary-foreground fill-primary-foreground"
              }
            />
            <Text
              className={`font-bold text-[17px] leading-[24px] ${playDisabled ? "text-muted-foreground" : "text-primary-foreground"}`}
            >
              {playLabel ?? "Watch Now"}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};
