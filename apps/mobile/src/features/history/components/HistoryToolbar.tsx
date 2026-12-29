import { TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import {
  StickyActiveItem,
  useStickyActiveList,
} from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import { HistoryFilterButton } from "@/features/history/components/HistoryFilterButton";
import type {
  HistoryFilters,
  HistoryViewMode,
} from "@/features/history/history";
import { SearchField } from "@/features/search/SearchField";

const GLOBAL_VIEW_OPTIONS: { value: HistoryViewMode; label: string }[] = [
  { value: "show", label: "Shows" },
  { value: "franchise", label: "Franchises" },
  { value: "season", label: "Seasons" },
  { value: "episode", label: "Episodes" },
];

interface HistoryToolbarProps {
  query: string;
  onChangeQuery: (value: string) => void;
  filters: HistoryFilters;
  genres: string[];
  onChangeFilters: (filters: HistoryFilters) => void;
  globalMode: HistoryViewMode;
  onChangeGlobalView: (mode: HistoryViewMode) => void;
}

export const HistoryToolbar: React.FC<HistoryToolbarProps> = ({
  query,
  onChangeQuery,
  filters,
  genres,
  onChangeFilters,
  globalMode,
  onChangeGlobalView,
}) => {
  // The active history view chip stays in view while the row scrolls.
  const stickyViews = useStickyActiveList("horizontal", {
    surface: "background",
  });

  return (
    <>
      <View className="flex-row items-center gap-3 px-5 mt-4">
        <SearchField
          value={query}
          onChangeText={onChangeQuery}
          placeholder="Search by title, genre, year..."
        />
        <HistoryFilterButton
          filters={filters}
          genres={genres}
          onChange={onChangeFilters}
        />
      </View>

      <View className="flex-row items-center gap-2 px-5 mt-3">
        <Text className="text-[12px] leading-[16px] font-semibold text-muted-foreground">
          View
        </Text>
        <Animated.ScrollView
          ref={stickyViews.scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          {...stickyViews.smoothScrollProps}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 6, paddingRight: 20 }}
        >
          {GLOBAL_VIEW_OPTIONS.map((option) => {
            const selected = globalMode === option.value;
            return (
              <StickyActiveItem
                key={option.value}
                list={stickyViews}
                active={selected}
              >
                <TouchableOpacity
                  onPress={() => {
                    if (selected) stickyViews.revealActive();
                    onChangeGlobalView(option.value);
                  }}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`Show history by ${option.label}`}
                  accessibilityState={{ selected }}
                  className={`h-8 justify-center px-3 rounded-md border ${
                    selected
                      ? "bg-primary/15 border-primary/40"
                      : "bg-muted/40 border-border/50"
                  }`}
                >
                  <Text
                    className={`text-[13px] leading-[18px] font-semibold ${
                      selected ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              </StickyActiveItem>
            );
          })}
        </Animated.ScrollView>
      </View>
    </>
  );
};
