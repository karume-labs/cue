import { View } from "react-native";
import { SearchField } from "@/features/search/SearchField";
import type { SettingsSearchState } from "@/features/settings/search/use-settings-search";

interface SettingsSearchBarProps {
  search: SettingsSearchState;
}

// The search field at the top of Settings, compact like every other search bar.
export const SettingsSearchBar = ({ search }: SettingsSearchBarProps) => {
  const { query, setQuery } = search;
  return (
    <View className="px-5 pt-2 pb-3">
      <View className="flex-row items-center">
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search settings"
        />
      </View>
    </View>
  );
};
