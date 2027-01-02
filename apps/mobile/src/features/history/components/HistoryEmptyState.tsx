import { History as HistoryIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { router } from "@/lib/navigation";

interface HistoryEmptyStateProps {
  hasGroups: boolean;
  enabled: boolean;
  isFiltered: boolean;
  onEnableTracking: () => void;
  onResetFilters: () => void;
}

export const HistoryEmptyState: React.FC<HistoryEmptyStateProps> = ({
  hasGroups,
  enabled,
  isFiltered,
  onEnableTracking,
  onResetFilters,
}) => (
  <View className="items-center pt-16 px-6 gap-3">
    <View className="size-14 rounded-md bg-card border border-border/60 items-center justify-center">
      <Icon as={HistoryIcon} size={22} className="text-primary" />
    </View>
    <Text className="text-foreground font-bold text-[17px] leading-[24px] text-center">
      {hasGroups ? "No history items match" : "No watch history yet"}
    </Text>
    <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
      {hasGroups
        ? "Try a different search or filter."
        : enabled
          ? "Start a movie or an episode and it will appear here with its progress."
          : "Turn on tracking to save the movies and episodes you watch."}
    </Text>
    {!hasGroups && enabled && (
      <TouchableOpacity
        onPress={() => router.push("/(tabs)/discover")}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Open Home to start a movie or an episode"
        className="mt-2 min-h-10 px-4 justify-center rounded-md bg-primary"
      >
        <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
          Open Home
        </Text>
      </TouchableOpacity>
    )}
    {!hasGroups && !enabled && (
      <TouchableOpacity
        onPress={onEnableTracking}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Turn on history tracking"
        className="mt-2 min-h-10 px-4 justify-center rounded-md bg-primary"
      >
        <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
          Turn on tracking
        </Text>
      </TouchableOpacity>
    )}
    {hasGroups && isFiltered && (
      <TouchableOpacity
        onPress={onResetFilters}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Reset history filters"
        className="mt-2 min-h-10 px-4 justify-center rounded-md border border-border/60 bg-muted/50"
      >
        <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
          Reset filters
        </Text>
      </TouchableOpacity>
    )}
  </View>
);
