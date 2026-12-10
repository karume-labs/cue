import { ScrollView, TouchableOpacity } from "react-native";
import { Text } from "@/components/ui/text";

interface SeasonPickerProps {
  seasons: number[];
  activeSeason: number | undefined;
  onSelect: (season: number) => void;
}

// Horizontal season chips above the episode list.
export const SeasonPicker = ({
  seasons,
  activeSeason,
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
        return (
          <TouchableOpacity
            key={season}
            onPress={() => onSelect(season)}
            accessibilityLabel={`Season ${season}`}
            accessibilityState={{ selected }}
            activeOpacity={0.7}
            className={`min-h-9 px-4 rounded-xs border items-center justify-center ${selected ? "bg-primary border-primary" : "bg-muted border-border"}`}
          >
            <Text
              className={`text-[15px] leading-[22px] font-semibold ${selected ? "text-primary-foreground" : "text-muted-foreground"}`}
            >
              {season}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
