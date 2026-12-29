import { History as HistoryIcon } from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { CueLogo } from "@/components/core/CueLogo";
import { FilterBottomSheetButton } from "@/components/core/FilterBottomSheetButton";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useDiscoverScreenState } from "@/features/discover/components/use-discover-screen-state";
import { GENRE_CHIPS } from "@/features/discover/components/use-discover-screen-state";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { SearchField } from "@/features/search/SearchField";
import { router } from "@/lib/navigation";

interface DiscoverScreenContentPart2Props {
  state: ReturnType<typeof useDiscoverScreenState>;
}

export const DiscoverScreenContentPart2 = ({
  state,
}: DiscoverScreenContentPart2Props) => {
  const { genre, query, setFilters, setGenre, setQuery } = state;
  return (
    <>
      <View className="flex-row items-center gap-3 pt-3 px-4">
        <CueLogo size={32} />
        <SearchField value={query} onChangeText={setQuery} />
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="grow-0 shrink-0 py-3"
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {GENRE_CHIPS.map((chip) => {
          const selected =
            (genre === undefined && chip.id === "All") || genre === chip.id;
          return (
            <Badge
              key={chip.id}
              asChild
              variant={selected ? "default" : "outline"}
              className={`min-h-9 rounded-xs px-4 justify-center ${selected ? "bg-primary border-primary" : "bg-card border-border/50"}`}
            >
              <TouchableOpacity
                onPress={() =>
                  setGenre(chip.id === "All" ? undefined : chip.id)
                }
                activeOpacity={0.7}
              >
                <Text
                  className={`text-[13px] leading-[18px] font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}
                >
                  {chip.label.replace(/^[^\p{L}]+/u, "")}
                </Text>
              </TouchableOpacity>
            </Badge>
          );
        })}
      </ScrollView>
    </>
  );
};
