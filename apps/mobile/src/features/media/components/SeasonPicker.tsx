import { TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import {
  StickyActiveItem,
  useStickyActiveList,
} from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";

interface SeasonPickerProps {
  seasons: number[];
  activeSeason: number | undefined;
  /** Seasons with every episode watched: shown with an outer outline. */
  watchedSeasons?: number[];
  onSelect: (season: number) => void;
}

// Horizontal season chips above the episode list. A watched season keeps a
// primary outline outside the chip, also when the chip is the active one, so
// the seasons already done read at a glance. Every chip reserves the outline
// space so adding the ring never changes a button's size. The active season
// stays in view when the row scrolls, so a long show never hides it.
export const SeasonPicker = ({
  seasons,
  activeSeason,
  watchedSeasons = [],
  onSelect,
}: SeasonPickerProps) => {
  const sticky = useStickyActiveList("horizontal", { surface: "background" });
  return (
    <Animated.ScrollView
      ref={sticky.scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      {...sticky.smoothScrollProps}
      className="mb-3"
      contentContainerStyle={{ gap: 8 }}
    >
      {seasons.map((season) => {
        const selected = season === activeSeason;
        const watched = watchedSeasons.includes(season);
        return (
          <StickyActiveItem key={season} list={sticky} active={selected}>
            <View
              className={`rounded-[10px] border p-0.5 ${
                watched ? "border-primary" : "border-transparent"
              }`}
            >
              <TouchableOpacity
                onPress={() => {
                  if (selected) sticky.revealActive();
                  onSelect(season);
                }}
                accessibilityLabel={`Season ${season}${watched ? ", watched" : ""}`}
                accessibilityState={{ selected }}
                activeOpacity={0.7}
                className={`min-h-9 flex-row items-center justify-center px-4 rounded-xs border ${
                  selected
                    ? "bg-primary border-primary"
                    : "bg-muted border-border"
                }`}
              >
                <Text
                  className={`text-[15px] leading-[22px] font-semibold ${
                    selected
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {season}
                </Text>
              </TouchableOpacity>
            </View>
          </StickyActiveItem>
        );
      })}
    </Animated.ScrollView>
  );
};
