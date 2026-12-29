import { Pause, Play } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { DownloadState } from "@/features/shared/store/types";
import { useThemeColors } from "@/lib/use-theme-colors";
import { DownloadService } from "@/services/downloads/download-manager";
import type { Movie } from "@/types/movie";

export interface MediaPrimaryActionProps {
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

interface DownloadViewProps {
  download: DownloadState;
}

export const ActiveDownloadView = ({ download }: DownloadViewProps) => (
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
      <Text className="text-foreground font-bold">Pause</Text>
      <Icon as={Pause} size={18} className="text-foreground" />
    </TouchableOpacity>
  </View>
);

export const PausedDownloadView = ({ download }: DownloadViewProps) => (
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
      <Text className="text-primary-foreground font-bold">Resume</Text>
      <Icon
        as={Play}
        size={18}
        className="text-primary-foreground fill-primary-foreground"
      />
    </TouchableOpacity>
  </View>
);

export const MediaPrimaryActionState = ({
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
  return {
    activeDownload,
    colors,
    completeDownloads,
    isDownloadLoading,
    isPlayLoading,
    movie,
    onDownloadPress,
    onPrimaryPlay,
    onToggleReminder,
    pausedDownload,
    playDisabled,
    playLabel,
    progress,
    reminderSet,
  };
};

export const useMediaPrimaryActionState = MediaPrimaryActionState;
