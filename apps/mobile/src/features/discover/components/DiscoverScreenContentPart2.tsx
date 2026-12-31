import {
  History as HistoryIcon,
  Search as SearchIcon,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { CueLogo } from "@/components/core/CueLogo";
import { FilterBottomSheetButton } from "@/components/core/FilterBottomSheetButton";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import type { useDiscoverScreenState } from "@/features/discover/components/use-discover-screen-state";
import { GENRE_CHIPS } from "@/features/discover/components/use-discover-screen-state";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { router } from "@/lib/navigation";

interface DiscoverScreenContentPart2Props {
  state: ReturnType<typeof useDiscoverScreenState>;
}

export const DiscoverScreenContentPart2 = ({
  state,
}: DiscoverScreenContentPart2Props) => {
  const { genre, setFilters, setGenre, stickyGenres } = state;
  return (
    <View className="flex-row items-center gap-2 py-3 px-4">
      <CueLogo size={48} />

      <Animated.ScrollView
        ref={stickyGenres.scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        {...stickyGenres.smoothScrollProps}
        className="flex-1"
        contentContainerStyle={{ alignItems: "center", gap: 8 }}
      >
        {GENRE_CHIPS.map((chip) => {
          const selected =
            (genre === undefined && chip.id === "All") || genre === chip.id;
          return (
            <StickyActiveItem
              key={chip.id}
              list={stickyGenres}
              active={selected}
            >
              <Badge
                asChild
                variant={selected ? "default" : "outline"}
                className={`min-h-9 rounded-xs px-4 justify-center ${selected ? "bg-primary border-primary" : "bg-card border-border/50"}`}
              >
                <TouchableOpacity
                  onPress={() => {
                    if (selected) stickyGenres.revealActive();
                    setGenre(chip.id === "All" ? undefined : chip.id);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-[13px] leading-[18px] font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
                  >
                    {chip.label.replace(/^[^\p{L}]+/u, "")}
                  </Text>
                </TouchableOpacity>
              </Badge>
            </StickyActiveItem>
          );
        })}
      </Animated.ScrollView>

      <View className="flex-row items-center gap-2">
        <HelpTouchable
          help={HELP.discoverSearch}
          onPress={() => router.push("/search")}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Search"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={SearchIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        <HelpTouchable
          help={HELP.discoverHistory}
          onPress={() => router.push("/history")}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Watch history"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={HistoryIcon} className="text-foreground" size={18} />
        </HelpTouchable>
        <FilterBottomSheetButton onFilterChange={setFilters} />
      </View>
    </View>
  );
};
