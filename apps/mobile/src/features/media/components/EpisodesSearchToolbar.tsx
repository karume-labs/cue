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
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import {
  type EpisodeStatusFilter,
  SORT_LABELS,
  type SortKey,
} from "@/features/media/components/SeasonEpisodesSection";
import SearchField from "@/features/search/SearchField";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

const SORT_KEYS: SortKey[] = ["episode", "rating", "date"];

const STATUS_OPTIONS: { label: string; value: EpisodeStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Watched", value: "watched" },
  { label: "Unwatched", value: "unwatched" },
];

interface EpisodesSearchToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: SortKey;
  onSortChange: (sortBy: SortKey) => void;
  status: EpisodeStatusFilter;
  onStatusChange: (status: EpisodeStatusFilter) => void;
}

// Search bar and one filter icon for the episode list. The sheet holds the
// sort order and the watched state, the two filters that fit episodes.
export const EpisodesSearchToolbar = ({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  status,
  onStatusChange,
}: EpisodesSearchToolbarProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["50%"], []);
  const [draftSort, setDraftSort] = useState<SortKey>(sortBy);
  const [draftStatus, setDraftStatus] = useState<EpisodeStatusFilter>(status);
  const appliedCount =
    (sortBy !== "episode" ? 1 : 0) + (status !== "all" ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraftSort(sortBy);
    setDraftStatus(status);
    bottomSheetRef.current?.present();
  }, [sortBy, status]);

  const handleApply = useCallback(() => {
    onSortChange(draftSort);
    onStatusChange(draftStatus);
    bottomSheetRef.current?.dismiss();
  }, [draftSort, draftStatus, onSortChange, onStatusChange]);

  const handleReset = useCallback(() => {
    setDraftSort("episode");
    setDraftStatus("all");
    onSortChange("episode");
    onStatusChange("all");
  }, [onSortChange, onStatusChange]);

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
    <View className="flex-row items-center gap-3 mb-2">
      <SearchField
        value={searchQuery}
        onChangeText={onSearchChange}
        placeholder="Search episodes..."
      />
      <View>
        <HelpTouchable
          help={HELP.filterEpisodes}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter episodes"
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

            <View className="mb-6">
              <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
                Sort by
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {SORT_KEYS.map((key) => (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setDraftSort(key)}
                    activeOpacity={0.7}
                  >
                    <Badge
                      variant={draftSort === key ? "default" : "outline"}
                      className={
                        draftSort === key
                          ? "min-h-9 px-4 rounded-xs"
                          : "min-h-9 px-4 rounded-xs border-border/50"
                      }
                    >
                      <Text className="text-[15px] leading-[22px]">
                        {SORT_LABELS[key]}
                      </Text>
                    </Badge>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="mb-6">
              <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
                Status
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {STATUS_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setDraftStatus(option.value)}
                    activeOpacity={0.7}
                  >
                    <Badge
                      variant={
                        draftStatus === option.value ? "default" : "outline"
                      }
                      className={
                        draftStatus === option.value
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
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3">
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                {appliedCount > 0
                  ? `Apply ${appliedCount} filter${appliedCount > 1 ? "s" : ""}`
                  : "Apply"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
