import { SearchIcon, X as XIcon } from "lucide-react-native";
import { View } from "react-native";
import { useUniwind } from "uniwind";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PLACEHOLDER } from "@/lib/colors";

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  autoFocus?: boolean;
  placeholder?: string;
}

/**
 * The one search input. The tab field and the search screen both use it, so
 * the placeholder, the clear button and the theme behaviour cannot drift.
 * The box is the root: an extra wrapper with `flex-1` around it took the height
 * from the text and squeezed the field to about 34 dp.
 */
const SearchField = ({
  value,
  onChangeText,
  onSubmit,
  autoFocus,
  placeholder = "Search movies, shows, anime...",
}: SearchFieldProps) => {
  // A theme switch does not repaint the native placeholder, so the field is
  // rebuilt when the theme changes.
  const { theme } = useUniwind();
  return (
    <View className="flex-1 flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-xs px-4 h-12">
      <Icon as={SearchIcon} className="text-muted-foreground/70" size={16} />
      <Input
        key={theme}
        className="flex-1 text-[15px] leading-[22px] text-foreground border-0 shadow-none h-auto py-0 px-0"
        style={{ backgroundColor: "transparent" }}
        placeholder={placeholder}
        placeholderTextColor={PLACEHOLDER}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {!!value && (
        <HelpTouchable
          help={HELP.searchClear}
          onPress={() => onChangeText("")}
          hitSlop={8}
          accessibilityLabel="Clear search"
        >
          <Icon as={XIcon} className="text-muted-foreground/70" size={16} />
        </HelpTouchable>
      )}
    </View>
  );
};

export default SearchField;
