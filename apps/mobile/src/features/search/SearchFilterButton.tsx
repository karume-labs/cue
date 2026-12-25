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
import { setOverlayOpen } from "@/lib/overlayGate";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

export type SearchTypeFilter = "all" | "movie" | "tv";

const TYPES: { label: string; value: SearchTypeFilter }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "Shows", value: "tv" },
];

interface SearchFilterButtonProps {
  value: SearchTypeFilter;
  onChange: (value: SearchTypeFilter) => void;
}

// Filter icon for the search screen: limits the result wall to films or shows.
const SearchFilterButton = ({ value, onChange }: SearchFilterButtonProps) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useMemo(() => ["40%"], []);
  const [draft, setDraft] = useState<SearchTypeFilter>(value);
  const appliedCount = value === "all" ? 0 : 1;

  const handleOpenPress = useCallback(() => {
    setDraft(value);
    bottomSheetRef.current?.present();
  }, [value]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft("all");
    onChange("all");
  }, [onChange]);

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
          help={HELP.filterSearch}
          onPress={handleOpenPress}
          accessibilityRole="button"
          accessibilityLabel="Filter search results"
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
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: sheetBottom,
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
              Type
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {TYPES.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => setDraft(option.value)}
                  activeOpacity={0.7}
                >
                  <Badge
                    variant={draft === option.value ? "default" : "outline"}
                    className={
                      draft === option.value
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

          <TouchableOpacity
            onPress={handleApply}
            className="h-12 bg-primary rounded-md items-center justify-center mt-2"
          >
            <Text className="text-primary-foreground font-bold text-[15px] leading-[22px]">
              Apply
            </Text>
          </TouchableOpacity>
        </BottomSheetScrollView>
      </BottomSheetModal>
    </View>
  );
};

export default SearchFilterButton;
