import { Clock, X } from "lucide-react-native";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

interface RecentSearchBadgesProps {
  searches: string[];
  onSelect: (query: string) => void;
  onRemove: (query: string) => void;
  onClear: () => void;
}

// The search history as one row of badges under the search bar. The row
// scrolls sideways, so many past searches never take more than one line.
// Tapping a badge runs that search again; the small X drops it.
const RecentSearchBadges = ({
  searches,
  onSelect,
  onRemove,
  onClear,
}: RecentSearchBadgesProps) => {
  if (searches.length === 0) return null;
  return (
    <View className="flex-row items-center gap-1 pb-3 shrink-0">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        keyboardShouldPersistTaps="handled"
      >
        {searches.map((recent) => (
          <TouchableOpacity
            key={recent}
            onPress={() => onSelect(recent)}
            activeOpacity={0.7}
            accessibilityLabel={`Search again for ${recent}`}
            className="h-8 flex-row items-center gap-1.5 rounded-md border border-border/60 bg-card pl-2.5 pr-1.5"
          >
            <Icon as={Clock} size={12} className="text-muted-foreground" />
            <Text
              numberOfLines={1}
              className="max-w-40 text-foreground text-[13px] leading-[18px] font-medium"
            >
              {recent}
            </Text>
            <HelpTouchable
              help={HELP.recentRemove}
              onPress={() => onRemove(recent)}
              hitSlop={8}
              accessibilityLabel={`Remove ${recent} from search history`}
              className="size-5 items-center justify-center"
            >
              <Icon as={X} size={12} className="text-muted-foreground/70" />
            </HelpTouchable>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TouchableOpacity
        onPress={onClear}
        hitSlop={8}
        accessibilityLabel="Clear search history"
        className="pr-4 pl-1"
      >
        <Text className="text-primary text-[13px] leading-[18px] font-semibold">
          Clear
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default RecentSearchBadges;
