import { CheckCircle } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HistoryItemActions } from "@/features/history/components/HistoryItemActions";
import { HistoryPoster } from "@/features/history/components/HistoryPoster";
import {
  type HistoryItem,
  historyDayLabel,
  historyTimeLabel,
} from "@/features/history/history";
import { formatTime } from "@/lib/format";

interface HistoryRowProps {
  item: HistoryItem;
  resuming?: boolean;
  onOpen: () => void;
  onResume: () => void;
  onMarkWatched: () => void;
  onDelete: () => void;
}

export const HistoryRow: React.FC<HistoryRowProps> = ({
  item,
  resuming,
  onOpen,
  onResume,
  onMarkWatched,
  onDelete,
}) => {
  const remaining = Math.max(0, item.durationSeconds - item.currentTime);
  const day = historyDayLabel(item.updatedAt);
  const time = historyTimeLabel(item.updatedAt);

  return (
    <View className="bg-card border border-border/50 rounded-md p-3 mb-3">
      <View className="flex-row gap-3">
        <HistoryPoster
          cover={item.movie.medium_cover_image}
          title={item.movie.title}
          onOpen={onOpen}
        />

        <View className="flex-1">
          <TouchableOpacity
            onPress={onOpen}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.movie.title}`}
          >
            <Text
              numberOfLines={2}
              className="text-[15px] leading-[22px] font-semibold text-foreground"
            >
              {item.movie.title}
            </Text>
            <View className="flex-row items-center flex-wrap gap-1.5 mt-1">
              {item.episode && (
                <View className="rounded-xs bg-primary/15 px-1.5 py-0.5">
                  <Text className="text-[11px] leading-[15px] font-bold text-primary">
                    {item.episode.label}
                  </Text>
                </View>
              )}
              {item.movie.year ? (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">
                  {item.movie.year}
                </Text>
              ) : null}
              {item.movie.genres.length > 0 && (
                <>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground/50">
                    •
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="flex-1 text-[13px] leading-[18px] text-muted-foreground"
                  >
                    {item.movie.genres.slice(0, 2).join(", ")}
                  </Text>
                </>
              )}
            </View>
          </TouchableOpacity>

          <View className="mt-2">
            {item.watched ? (
              <View className="flex-row items-center gap-1.5">
                <Icon as={CheckCircle} size={13} className="text-primary" />
                <Text className="text-[13px] leading-[18px] font-semibold text-primary">
                  Watched
                </Text>
              </View>
            ) : (
              <>
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    {Math.round(item.progress)}% watched
                  </Text>
                  {item.durationSeconds > 0 && (
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">
                      {formatTime(remaining)} left
                    </Text>
                  )}
                </View>
                <View className="h-1.5 bg-primary/20 rounded-md">
                  <View
                    className="h-full bg-primary rounded-md"
                    style={{ width: `${Math.max(2, item.progress)}%` }}
                  />
                </View>
              </>
            )}
          </View>

          <Text className="mt-1.5 text-[13px] leading-[18px] text-muted-foreground/80">
            {day}
            {time ? ` · ${time}` : ""}
          </Text>
        </View>

        <HistoryItemActions
          title={item.movie.title}
          episodeLabel={item.episode?.label}
          watched={item.watched}
          showResume
          resuming={resuming}
          onResume={onResume}
          onMarkWatched={onMarkWatched}
          onDelete={onDelete}
        />
      </View>
    </View>
  );
};
