import { Search } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { SettingsSearchState } from "@/features/settings/search/use-settings-search";

interface SettingsSearchEmptyProps {
  search: SettingsSearchState;
}

// Shown only while a search is active and no setting matches yet.
export const SettingsSearchEmpty = ({ search }: SettingsSearchEmptyProps) => {
  const { active, matchedIds, query, searching } = search;
  if (!active || matchedIds.length > 0) return null;
  if (searching) {
    return (
      <View className="items-center px-6 pt-16 gap-3">
        <View className="size-14 items-center justify-center rounded-md bg-muted/60">
          <Icon as={Search} size={24} className="text-muted-foreground" />
        </View>
        <Text className="text-[17px] leading-[24px] font-semibold text-foreground text-center">
          Searching settings...
        </Text>
      </View>
    );
  }
  return (
    <View className="items-center px-6 pt-16 gap-3">
      <View className="size-14 items-center justify-center rounded-md bg-muted/60">
        <Icon as={Search} size={24} className="text-muted-foreground" />
      </View>
      <Text className="text-[17px] leading-[24px] font-semibold text-foreground text-center">
        No settings match “{query.trim()}”
      </Text>
      <Text className="text-[13px] leading-[18px] text-muted-foreground text-center">
        Try a word like “theme”, “subtitles”, or “storage”.
      </Text>
    </View>
  );
};
