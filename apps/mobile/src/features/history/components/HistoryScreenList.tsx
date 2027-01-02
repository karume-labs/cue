import { FlatList, TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { HistoryDisplayItem } from "@/features/history/components/HistoryDisplayItem";
import { HistoryEmptyState } from "@/features/history/components/HistoryEmptyState";
import type {
  HistoryDisplayRow,
  HistoryGroup,
  HistoryItem,
  HistoryViewMode,
} from "@/features/history/history";

interface HistoryScreenListProps {
  rows: HistoryDisplayRow[];
  allGroupsCount: number;
  groupsCount: number;
  isFiltered: boolean;
  enabled: boolean;
  bottomInset: number;
  resumingKey: string | null;
  onResetFilters: () => void;
  onEnableTracking: () => void;
  onOpen: (item: HistoryItem) => void;
  onResume: (item: HistoryItem) => void;
  onMarkWatched: (item: HistoryItem) => void;
  onMarkItemsWatched: (items: HistoryItem[]) => void;
  onDeleteItem: (item: HistoryItem) => void;
  onDeleteGroup: (title: string, items: HistoryItem[], note?: string) => void;
  onChangeGroupView: (group: HistoryGroup, mode: HistoryViewMode) => void;
}

export const HistoryScreenList: React.FC<HistoryScreenListProps> = ({
  rows,
  allGroupsCount,
  groupsCount,
  isFiltered,
  enabled,
  bottomInset,
  resumingKey,
  onResetFilters,
  onEnableTracking,
  onOpen,
  onResume,
  onMarkWatched,
  onMarkItemsWatched,
  onDeleteItem,
  onDeleteGroup,
  onChangeGroupView,
}) => (
  <FlatList
    data={rows}
    keyExtractor={(row) => row.key}
    contentContainerStyle={{
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: bottomInset + 32,
      flexGrow: 1,
    }}
    showsVerticalScrollIndicator={false}
    ListHeaderComponent={
      allGroupsCount > 0 ? (
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {isFiltered
              ? `${groupsCount} of ${allGroupsCount} titles`
              : `${allGroupsCount} title${allGroupsCount === 1 ? "" : "s"}`}
          </Text>
          {isFiltered && (
            <TouchableOpacity
              onPress={onResetFilters}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Reset history filters"
            >
              <Text className="text-[13px] leading-[18px] font-semibold text-primary">
                Reset filters
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : undefined
    }
    ListEmptyComponent={
      <HistoryEmptyState
        hasGroups={allGroupsCount > 0}
        enabled={enabled}
        isFiltered={isFiltered}
        onEnableTracking={onEnableTracking}
        onResetFilters={onResetFilters}
      />
    }
    renderItem={({ item: row }) => (
      <HistoryDisplayItem
        row={row}
        onChangeGroupView={onChangeGroupView}
        onOpen={onOpen}
        onResume={onResume}
        onMarkWatched={onMarkWatched}
        onMarkItemsWatched={onMarkItemsWatched}
        onDeleteItem={onDeleteItem}
        onDeleteGroup={onDeleteGroup}
        resumingKey={resumingKey}
      />
    )}
  />
);
