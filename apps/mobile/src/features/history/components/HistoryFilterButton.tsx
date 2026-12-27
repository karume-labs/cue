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
  activeHistoryFilterCount,
  DEFAULT_HISTORY_FILTERS,
  type HistoryFilters,
  type HistoryMediaFilter,
  type HistorySort,
  type HistoryStatusFilter,
} from "@/features/history/history";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

const MEDIA_TYPES: { label: string; value: HistoryMediaFilter }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "Shows", value: "tv" },
];

const STATUSES: { label: string; value: HistoryStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "In progress", value: "in_progress" },
  { label: "Watched", value: "watched" },
];

const SORTS: { label: string; value: HistorySort }[] = [
  { label: "Recently watched", value: "recent" },
  { label: "Title", value: "title" },
  { label: "Progress", value: "progress" },
];

interface HistoryFilterButtonProps {
  filters: HistoryFilters;
  genres: string[];
  onChange: (filters: HistoryFilters) => void;
}

const HistoryFilterButton = ({
  filters,
  genres,
  onChange,
}: HistoryFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["80%"], []);
  const [draft, setDraft] = useState<HistoryFilters>(filters);
  const appliedCount = activeHistoryFilterCount(filters);
  const draftCount = activeHistoryFilterCount(draft);

  const handleOpenPress = useCallback(() => {
    setDraft(filters);
    bottomSheetRef.current?.present();
  }, [filters]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_HISTORY_FILTERS);
    onChange(DEFAULT_HISTORY_FILTERS);
  }, [onChange]);

  const toggleGenre = useCallback((genre: string) => {
    setDraft((previous) => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter((value) => value !== genre)
        : [...previous.genres, genre],
    }));
  }, []);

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
          help={HELP.filterHistory}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter watch history"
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
                Filter history
              </Text>
              <TouchableOpacity onPress={handleReset} hitSlop={8}>
                <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
                  Reset
                </Text>
              </TouchableOpacity>
            </View>

            <Section label="Type">
              <View className="flex-row flex-wrap gap-2">
                {MEDIA_TYPES.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={draft.mediaType === option.value}
                    onPress={() =>
                      setDraft((previous) => ({
                        ...previous,
                        mediaType: option.value,
                      }))
                    }
                  />
                ))}
              </View>
            </Section>

            <Section label="Status">
              <View className="flex-row flex-wrap gap-2">
                {STATUSES.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={draft.status === option.value}
                    onPress={() =>
                      setDraft((previous) => ({
                        ...previous,
                        status: option.value,
                      }))
                    }
                  />
                ))}
              </View>
            </Section>

            <Section label="Sort by">
              <View className="flex-row flex-wrap gap-2">
                {SORTS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={draft.sort === option.value}
                    onPress={() =>
                      setDraft((previous) => ({
                        ...previous,
                        sort: option.value,
                      }))
                    }
                  />
                ))}
              </View>
            </Section>

            {genres.length > 0 && (
              <Section label="Genre">
                <View className="flex-row flex-wrap gap-2">
                  {genres.map((genre) => (
                    <Chip
                      key={genre}
                      label={genre}
                      selected={draft.genres.includes(genre)}
                      onPress={() => toggleGenre(genre)}
                    />
                  ))}
                </View>
              </Section>
            )}
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3">
            <TouchableOpacity
              onPress={handleApply}
              className="h-12 bg-primary rounded-md items-center justify-center"
            >
              <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
                {draftCount > 0
                  ? `Apply ${draftCount} filter${draftCount > 1 ? "s" : ""}`
                  : "Apply"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

const Section = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <View className="mb-6">
    <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
      {label}
    </Text>
    {children}
  </View>
);

const Chip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
    <Badge
      variant={selected ? "default" : "outline"}
      className={
        selected
          ? "min-h-9 px-4 rounded-xs"
          : "min-h-9 px-4 rounded-xs border-border/50"
      }
    >
      <Text className="text-[15px] leading-[22px]">{label}</Text>
    </Badge>
  </TouchableOpacity>
);

export default HistoryFilterButton;
