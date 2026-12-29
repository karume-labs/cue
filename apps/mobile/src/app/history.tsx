import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HistoryScreenList } from "@/features/history/components/HistoryScreenList";
import { HistoryToolbar } from "@/features/history/components/HistoryToolbar";
import { HistoryTopBar } from "@/features/history/components/HistoryTopBar";
import type { HistoryItem } from "@/features/history/history";
import { historyConfirmCopy } from "@/features/history/history-confirm-copy";
import { useWatchHistoryController } from "@/features/history/use-watch-history-controller";
import { useWatchHistoryData } from "@/features/history/use-watch-history-data";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { router } from "@/lib/navigation";

const WatchHistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const actions = useWatchHistoryController();
  const data = useWatchHistoryData(actions.filters, actions.query);
  const copy = historyConfirmCopy(actions.confirm, data.allItems.length);

  const deleteItem = (item: HistoryItem) => {
    actions.setConfirm({
      kind: "delete",
      title: item.movie.title,
      keys: [item.key],
      note: item.episode?.label,
    });
  };

  const confirmCurrent = () => {
    if (actions.confirm?.kind === "clear") actions.confirmClear();
    else if (actions.confirm?.kind === "delete") {
      actions.confirmDelete(actions.confirm.keys);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <HistoryTopBar
        enabled={data.enabled}
        itemCount={data.allItems.length}
        onBack={() => router.back()}
        onClearAll={() => actions.setConfirm({ kind: "clear" })}
        onEnableTracking={actions.enableTracking}
      />
      <HistoryToolbar
        query={actions.query}
        onChangeQuery={actions.setQuery}
        filters={actions.filters}
        genres={data.genres}
        onChangeFilters={actions.setFilters}
        globalMode={data.globalMode}
        onChangeGlobalView={actions.changeGlobalView}
      />
      <HistoryScreenList
        rows={data.rows}
        allGroupsCount={data.allGroups.length}
        groupsCount={data.groups.length}
        isFiltered={data.isFiltered}
        enabled={data.enabled}
        bottomInset={insets.bottom}
        resumingKey={actions.resumingKey}
        onResetFilters={actions.resetFilters}
        onEnableTracking={actions.enableTracking}
        onOpen={actions.openDetail}
        onResume={(item) => actions.resumeItem(item, data.preferredQuality)}
        onMarkWatched={actions.markWatched}
        onMarkItemsWatched={actions.markItemsWatched}
        onDeleteItem={deleteItem}
        onDeleteGroup={actions.confirmDeleteGroup}
        onChangeGroupView={(group, mode) =>
          actions.changeGroupView(group, mode, data.globalMode, data.overrides)
        }
      />
      <ConfirmSheet
        open={actions.confirm != null}
        title={copy.title}
        message={copy.message}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: actions.confirm?.kind === "clear" ? "Clear all" : "Delete",
            variant: "destructive",
            onPress: confirmCurrent,
          },
        ]}
        onOpenChange={(open) => {
          if (!open) actions.setConfirm(null);
        }}
      />
    </View>
  );
};

export default WatchHistoryScreen;
