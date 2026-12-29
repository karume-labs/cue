import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { AggregateCard } from "@/features/history/components/AggregateCard";
import { HistoryRow } from "@/features/history/components/HistoryRow";
import { HistoryViewChips } from "@/features/history/components/HistoryViewChips";
import type {
  HistoryDisplayRow,
  HistoryGroup,
  HistoryItem,
  HistoryViewMode,
} from "@/features/history/history";

interface HistoryDisplayItemProps {
  row: HistoryDisplayRow;
  onChangeGroupView: (group: HistoryGroup, mode: HistoryViewMode) => void;
  onOpen: (item: HistoryItem) => void;
  onResume: (item: HistoryItem) => void;
  onMarkWatched: (item: HistoryItem) => void;
  onMarkItemsWatched: (items: HistoryItem[]) => void;
  onDeleteItem: (item: HistoryItem) => void;
  onDeleteGroup: (title: string, items: HistoryItem[], note?: string) => void;
  resumingKey: string | null;
}

export const HistoryDisplayItem: React.FC<HistoryDisplayItemProps> = ({
  row,
  onChangeGroupView,
  onOpen,
  onResume,
  onMarkWatched,
  onMarkItemsWatched,
  onDeleteItem,
  onDeleteGroup,
  resumingKey,
}) => {
  if (row.type === "item") {
    const item = row.item;
    return (
      <HistoryRow
        item={item}
        resuming={resumingKey === item.key}
        onOpen={() => onOpen(item)}
        onResume={() => onResume(item)}
        onMarkWatched={() => onMarkWatched(item)}
        onDelete={() => onDeleteItem(item)}
      />
    );
  }

  if (row.type === "header") {
    const group = row.group;
    return (
      <View className="mb-1 px-1">
        <Text
          numberOfLines={1}
          className="text-[16px] leading-[22px] font-bold text-foreground"
        >
          {group.kind === "franchise"
            ? `${group.title} franchise`
            : group.title}
        </Text>
        <Text
          numberOfLines={1}
          className="text-[12px] leading-[16px] text-muted-foreground"
        >
          {group.kind === "franchise" && group.memberTitles.length > 1
            ? `Franchise · ${group.memberTitles.join(" · ")}`
            : `${group.watchedCount} of ${group.items.length} watched`}
        </Text>
        <HistoryViewChips
          options={row.options}
          value={row.view}
          onChange={(mode) => onChangeGroupView(group, mode)}
        />
      </View>
    );
  }

  if (row.type === "season") {
    const { group, season } = row;
    const latestItem = season.items[0];
    return (
      <AggregateCard
        movie={season.movie}
        title={season.title}
        badge={season.season != null ? `Season ${season.season}` : "Show"}
        watchedCount={season.watchedCount}
        totalCount={season.items.length}
        progress={season.progress}
        watched={season.watched}
        updatedAt={season.updatedAt}
        latestEpisodeLabel={latestItem?.episode?.label}
        resumeItem={season.resumeItem}
        resuming={
          season.resumeItem != null && resumingKey === season.resumeItem.key
        }
        onOpen={() => latestItem && onOpen(latestItem)}
        onResume={() => season.resumeItem && onResume(season.resumeItem)}
        onMarkWatched={() => onMarkItemsWatched(season.items)}
        onDelete={() =>
          onDeleteGroup(
            group.title,
            season.items,
            season.season != null ? `Season ${season.season}` : undefined,
          )
        }
      />
    );
  }

  const group = row.group;
  const latestItem = group.items[0];
  return (
    <AggregateCard
      movie={group.movie}
      title={group.title}
      badge={
        group.kind === "franchise"
          ? group.memberTitles.length > 1
            ? `Franchise · ${group.memberTitles.length} titles`
            : "Franchise"
          : undefined
      }
      subtitle={
        group.kind === "franchise" && group.memberTitles.length > 1
          ? group.memberTitles.join(" · ")
          : undefined
      }
      watchedCount={group.watchedCount}
      totalCount={group.items.length}
      progress={group.progress}
      watched={group.watched}
      updatedAt={group.updatedAt}
      latestEpisodeLabel={latestItem?.episode?.label}
      resumeItem={group.resumeItem}
      resuming={
        group.resumeItem != null && resumingKey === group.resumeItem.key
      }
      view={row.view}
      viewOptions={row.options}
      onChangeView={(mode) => onChangeGroupView(group, mode)}
      onOpen={() => latestItem && onOpen(latestItem)}
      onResume={() => group.resumeItem && onResume(group.resumeItem)}
      onMarkWatched={() => onMarkItemsWatched(group.items)}
      onDelete={() => onDeleteGroup(group.title, group.items)}
    />
  );
};
