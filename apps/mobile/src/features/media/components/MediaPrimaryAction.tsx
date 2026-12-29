import { Bell, BellRing, CalendarClock, Play } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { MediaPrimaryActionContent } from "@/features/media/components/MediaPrimaryActionContent";
import {
  ActiveDownloadView,
  type MediaPrimaryActionProps,
  PausedDownloadView,
  useMediaPrimaryActionState,
} from "@/features/media/components/MediaPrimaryActionState";
import { playLocalDownload } from "@/features/media/services/pick-source/route-builder";
import { isUnreleased, releaseLabel } from "@/features/media/utils/release";
import { CONTINUE_WATCHING_MIN_PERCENT } from "@/lib/constants";

// The big action row: shows live download state, a local-play button when the
// title is stored on device, or Watch Now / Download otherwise.
export const MediaPrimaryAction = (props: MediaPrimaryActionProps) => {
  const state = useMediaPrimaryActionState(props);
  const {
    activeDownload,
    colors,
    completeDownloads,
    isPlayLoading,
    movie,
    onToggleReminder,
    pausedDownload,
    progress,
    reminderSet,
  } = state;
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
            <Text
              className={`text-[15px] leading-[22px] font-bold ${
                reminderSet ? "text-primary" : "text-foreground"
              }`}
            >
              {reminderSet ? "Reminder set" : "Remind me"}
            </Text>
            <Icon
              as={reminderSet ? BellRing : Bell}
              size={18}
              className={reminderSet ? "text-primary" : "text-foreground"}
            />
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
        onPress={() => playLocalDownload(completeDownloads[0])}
      >
        {isPlayLoading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <>
            <Text className="text-primary-foreground font-bold text-[17px] leading-[24px]">
              {progress > CONTINUE_WATCHING_MIN_PERCENT
                ? "Continue Watching"
                : "Play"}
            </Text>
            <Icon
              as={Play}
              size={20}
              className="text-primary-foreground fill-primary-foreground"
            />
          </>
        )}
      </TouchableOpacity>
    );
  }
  return <MediaPrimaryActionContent state={state} />;
};
