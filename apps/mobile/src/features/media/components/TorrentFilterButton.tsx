import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { ListFilterIcon } from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { TouchableOpacity, View } from "react-native";
import { Badge } from "@/components/ui/badge";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { TorrentFilter } from "@/features/media/utils/torrentGroups";
import { TORRENT_FILTERS } from "@/features/media/utils/torrentGroups";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

interface TorrentFilterButtonProps {
  filter: TorrentFilter;
  onFilterChange: (value: TorrentFilter) => void;
  showAllTorrents: boolean;
  onShowAllChange: (value: boolean) => void;
  /** True when the type filter applies (TV list with no episode target). */
  showKindFilter: boolean;
  /** True when duplicate releases are collapsed into the best one. */
  hasCollapsedTorrents: boolean;
}

interface Draft {
  filter: TorrentFilter;
  showAllTorrents: boolean;
}

// Filter icon for the sources search bar: release type for shows and the
// duplicate-release switch, in one bottom sheet.
const TorrentFilterButton = ({
  filter,
  onFilterChange,
  showAllTorrents,
  onShowAllChange,
  showKindFilter,
  hasCollapsedTorrents,
}: TorrentFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["50%"], []);
  const [draft, setDraft] = useState<Draft>({ filter, showAllTorrents });

  const appliedCount =
    (showKindFilter && filter !== "all" ? 1 : 0) +
    (hasCollapsedTorrents && showAllTorrents ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraft({ filter, showAllTorrents });
    bottomSheetRef.current?.present();
  }, [filter, showAllTorrents]);

  const handleApply = useCallback(() => {
    if (showKindFilter) onFilterChange(draft.filter);
    if (hasCollapsedTorrents) onShowAllChange(draft.showAllTorrents);
    bottomSheetRef.current?.dismiss();
  }, [
    draft,
    hasCollapsedTorrents,
    onFilterChange,
    onShowAllChange,
    showKindFilter,
  ]);

  const handleReset = useCallback(() => {
    setDraft({ filter: "all", showAllTorrents: false });
    if (showKindFilter) onFilterChange("all");
    if (hasCollapsedTorrents) onShowAllChange(false);
  }, [hasCollapsedTorrents, onFilterChange, onShowAllChange, showKindFilter]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <View>
      <View>
        <HelpTouchable
          help={HELP.filterSources}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter sources"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        {appliedCount > 0 && (
          <View className="absolute -top-1 -right-1 bg-primary rounded-md size-4 items-center justify-center">
            <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
              {appliedCount}
            </Text>
          </View>
        )}
      </View>

      <BottomSheetModal
        ref={bottomSheetRef}
        stackBehavior="push"
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
      >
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
          <View className="border-t border-border/40 px-6 pt-3">
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                Apply
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

export default TorrentFilterButton;
