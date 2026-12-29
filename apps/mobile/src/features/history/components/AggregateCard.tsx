import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { AggregateCardHeader } from "@/features/history/components/AggregateCardHeader";
import { AggregateProgress } from "@/features/history/components/AggregateProgress";
import { HistoryItemActions } from "@/features/history/components/HistoryItemActions";
import { HistoryPoster } from "@/features/history/components/HistoryPoster";
import { HistoryViewChips } from "@/features/history/components/HistoryViewChips";
import {
  type HistoryItem,
  type HistoryViewMode,
  type HistoryViewOption,
  historyDayLabel,
  historyTimeLabel,
} from "@/features/history/history";
import type { Movie } from "@/types/movie";

interface AggregateCardProps {
  movie: Movie;
  title: string;
  badge?: string;
  subtitle?: string;
  watchedCount: number;
  totalCount: number;
  progress: number;
  watched: boolean;
  updatedAt: number;
  latestEpisodeLabel?: string;
  resumeItem?: HistoryItem;
  resuming?: boolean;
  view?: HistoryViewMode;
  viewOptions?: HistoryViewOption[];
  onChangeView?: (value: HistoryViewMode) => void;
  onOpen: () => void;
  onResume: () => void;
  onMarkWatched: () => void;
  onDelete: () => void;
}

export const AggregateCard: React.FC<AggregateCardProps> = ({
  movie,
  title,
  badge,
  subtitle,
  watchedCount,
  totalCount,
  progress,
  watched,
  updatedAt,
  latestEpisodeLabel,
  resumeItem,
  resuming,
  view,
  viewOptions,
  onChangeView,
  onOpen,
  onResume,
  onMarkWatched,
  onDelete,
}) => {
  const day = historyDayLabel(updatedAt);
  const time = historyTimeLabel(updatedAt);
  const accessibilityTitle = badge ? `${title} ${badge}` : title;

  return (
    <View className="bg-card border border-border/50 rounded-md p-3 mb-3">
      <View className="flex-row gap-3">
        <HistoryPoster
          cover={movie.medium_cover_image}
          title={title}
          onOpen={onOpen}
        />

        <View className="flex-1">
          <TouchableOpacity
            onPress={onOpen}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Open ${title}`}
          >
            <Text
              numberOfLines={2}
              className="text-[15px] leading-[22px] font-semibold text-foreground"
            >
              {title}
            </Text>
            <AggregateCardHeader
              movie={movie}
              badge={badge}
              subtitle={subtitle}
            />
          </TouchableOpacity>

          <View className="mt-2">
            <AggregateProgress
              watched={watched}
              watchedCount={watchedCount}
              totalCount={totalCount}
              progress={progress}
            />
          </View>

          <Text className="mt-1.5 text-[13px] leading-[18px] text-muted-foreground/80">
            {day}
            {time ? ` · ${time}` : ""}
            {latestEpisodeLabel ? ` · Last ${latestEpisodeLabel}` : ""}
          </Text>

          {viewOptions && view && onChangeView && (
            <HistoryViewChips
              options={viewOptions}
              value={view}
              onChange={onChangeView}
            />
          )}
        </View>

        <HistoryItemActions
          title={accessibilityTitle}
          watched={watched}
          showResume={Boolean(resumeItem)}
          resuming={resuming}
          onResume={onResume}
          onMarkWatched={onMarkWatched}
          onDelete={onDelete}
        />
      </View>
    </View>
  );
};
