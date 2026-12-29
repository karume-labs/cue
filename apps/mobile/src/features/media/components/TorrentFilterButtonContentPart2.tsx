import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import type { useTorrentFilterButtonState } from "@/features/media/components/TorrentFilterButtonState";
import { TORRENT_FILTERS } from "@/features/media/utils/torrent-groups";

interface TorrentFilterButtonContentPart2Props {
  state: ReturnType<typeof useTorrentFilterButtonState>;
}

export const TorrentFilterButtonContentPart2 = ({
  state,
}: TorrentFilterButtonContentPart2Props) => {
  const {
    bottomSheetRef,
    draft,
    handleApply,
    handleReset,
    hasCollapsedTorrents,
    setDraft,
    sheetBottom,
    showKindFilter,
  } = state;
  return (
    <View style={{ flex: 1, paddingBottom: sheetBottom }}>
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-6 mt-2">
          <Text variant="title" className="text-foreground">
            Filters
          </Text>
          <TouchableOpacity onPress={handleReset} hitSlop={8}>
            <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
              Reset
            </Text>
          </TouchableOpacity>
        </View>

        {showKindFilter && (
          <View className="mb-6">
            <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
              Type
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {TORRENT_FILTERS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, filter: option.value }))
                  }
                  activeOpacity={0.7}
                >
                  <Badge
                    variant={
                      draft.filter === option.value ? "default" : "outline"
                    }
                    className={
                      draft.filter === option.value
                        ? "min-h-9 px-4 rounded-xs"
                        : "min-h-9 px-4 rounded-xs border-border/50"
                    }
                  >
                    <Text className="text-[15px] leading-[22px]">
                      {option.label}
                    </Text>
                  </Badge>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {hasCollapsedTorrents && (
          <View className="mb-6">
            <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
              Duplicates
            </Text>
            <View className="flex-row items-center justify-between py-1">
              <Text className="text-foreground/80 text-[15px] leading-[22px]">
                Show all duplicates
              </Text>
              <Switch
                checked={draft.showAllTorrents}
                onCheckedChange={(value) =>
                  setDraft((prev) => ({
                    ...prev,
                    showAllTorrents: value,
                  }))
                }
                accessibilityLabel="Toggle showing all duplicate torrents"
              />
            </View>
          </View>
        )}
      </BottomSheetScrollView>
      <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
        <SheetCloseButton
          className="flex-1"
          onPress={() => bottomSheetRef.current?.dismiss()}
        />
        <TouchableOpacity
          onPress={handleApply}
          className="h-12 flex-[1.5] bg-primary rounded-md items-center justify-center"
        >
          <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
            Apply
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
