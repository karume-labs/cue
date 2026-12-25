import { Check } from "lucide-react-native";
import { ScrollView, TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

interface SeasonPickerProps {
  seasons: number[];
  activeSeason: number | undefined;
  /** Seasons with every episode watched: shown with an outline and a tick. */
  watchedSeasons?: number[];
  onSelect: (season: number) => void;
}

// Horizontal season chips above the episode list. A watched season keeps an
// outline in the primary colour with a small tick, so the seasons already
// done read at a glance.
export const SeasonPicker = ({
  seasons,
  activeSeason,
  watchedSeasons = [],
  onSelect,
}: SeasonPickerProps) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-3"
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
    >
      {seasons.map((season) => {
        const selected = season === activeSeason;
        const watched = watchedSeasons.includes(season);
        return (
          <TouchableOpacity
            key={season}
            onPress={() => onSelect(season)}
            accessibilityLabel={`Season ${season}${watched ? ", watched" : ""}`}
            accessibilityState={{ selected }}
            activeOpacity={0.7}
            className={`min-h-9 flex-row items-center gap-1.5 px-4 rounded-xs border ${
              selected
                ? "bg-primary border-primary"
                : watched
                  ? "bg-transparent border-primary"
                  : "bg-muted border-border"
            }`}
          >
            {watched && !selected && (
              <Icon as={Check} size={13} className="text-primary" />
            )}
            <Text
              className={`text-[15px] leading-[22px] font-semibold ${
                selected
                  ? "text-primary-foreground"
                  : watched
                    ? "text-primary"
                    : "text-muted-foreground"
              }`}
            >
              {season}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
