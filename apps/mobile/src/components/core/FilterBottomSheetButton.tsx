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
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { HELP } from "@/features/help/catalog";
import {
  activeFilterCount,
  DEFAULT_FILTERS,
  type DownloadFilter,
  type FilterState,
  type SortOption,
} from "@/lib/filtering";
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

// Raw hex values for native-only props - must match global.css

const GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Drama",
  "Fantasy",
  "History",
  "Science Fiction",
  "Thriller",
  "Romance",
  "War",
];

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: "Rating", value: "rating" },
  { label: "Year", value: "year" },
  { label: "Title", value: "title" },
];

const DOWNLOAD_STATES: { label: string; value: DownloadFilter }[] = [
  { label: "Downloading", value: "downloading" },
  { label: "Complete", value: "complete" },
  { label: "Queued", value: "queued" },
];

interface FilterBottomSheetButtonProps {
  onFilterChange?: (filters: FilterState) => void;
}

const FilterBottomSheetButton = ({
  onFilterChange,
}: FilterBottomSheetButtonProps) => {
  const colors = useThemeColors();
  // The Apply button clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  // A tip hides while this sheet is open: two layers never stack.
  const overlayId = useId();
  // A sheet that is open when its screen goes away must not leave a mark.
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["75%"], []);

  const [applied, setApplied] = useState<FilterState>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<FilterState>(DEFAULT_FILTERS);

  const appliedCount = activeFilterCount(applied);
  const draftCount = activeFilterCount(draft);

  const handleOpenPress = useCallback(() => {
    setDraft(applied);
    bottomSheetRef.current?.present();
  }, [applied]);

  const handleApply = useCallback(() => {
    setApplied(draft);
    onFilterChange?.(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onFilterChange]);

  const handleReset = useCallback(() => {
    setDraft(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    onFilterChange?.(DEFAULT_FILTERS);
  }, [onFilterChange]);

  const toggleGenre = useCallback((genre: string) => {
    setDraft((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  }, []);

  const toggleDownloadState = useCallback((state: DownloadFilter) => {
    setDraft((prev) => ({
      ...prev,
      downloadStates: prev.downloadStates.includes(state)
        ? prev.downloadStates.filter((s) => s !== state)
        : [...prev.downloadStates, state],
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
        <Button
          help={HELP.filterCatalog}
          onPress={handleOpenPress}
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={ListFilterIcon} className="text-foreground" size={18} />
        </Button>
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
        snapPoints={snapPoints}
        enablePanDownToClose
        onChange={(index) => setOverlayOpen(overlayId, index >= 0)}
        index={0}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{
          backgroundColor: colors.border,
        }}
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
              <TouchableOpacity onPress={handleReset}>
                <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
                  Reset
                </Text>
              </TouchableOpacity>
            </View>

            <Section label="Availability">
              <View className="flex-row items-center justify-between py-1">
                <Text className="text-foreground/80 text-[15px] leading-[22px]">
                  Offline only
                </Text>
                <Switch
                  checked={draft.offlineOnly}
                  onCheckedChange={(val) =>
                    setDraft((p) => ({ ...p, offlineOnly: val }))
                  }
                />
              </View>
            </Section>

            <Section label="Sort by">
              <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
                {SORT_OPTIONS.map((opt) => (
                  <Chip
                    key={opt.value}
                    label={opt.label}
                    selected={draft.sortBy === opt.value}
                    onPress={() =>
                      setDraft((p) => ({ ...p, sortBy: opt.value }))
                    }
                  />
                ))}
              </View>
            </Section>

            <Section label="Download state">
              <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
                {DOWNLOAD_STATES.map((opt) => (
                  <Chip
                    key={opt.value}
                    label={opt.label}
                    selected={draft.downloadStates.includes(opt.value)}
                    onPress={() => toggleDownloadState(opt.value)}
                  />
                ))}
              </View>
            </Section>

            <Section label="Genre">
              <View className="flex-row gap-x-2 gap-y-1 flex-wrap">
                {GENRES.map((genre) => (
                  <Chip
                    key={genre}
                    label={genre}
                    selected={draft.genres.includes(genre)}
                    onPress={() => toggleGenre(genre)}
                  />
                ))}
              </View>
            </Section>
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

export default FilterBottomSheetButton;
