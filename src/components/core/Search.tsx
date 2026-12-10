import { SearchIcon, X as XIcon } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { useUniwind } from "uniwind";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { PLACEHOLDER } from "@/lib/colors";

interface SearchProps {
  value?: string;
  onChangeText?: (text: string) => void;
}

const Search = ({ value, onChangeText }: SearchProps) => {
  // A theme switch does not repaint the native placeholder, so the field is
  // rebuilt when the theme changes.
  const { theme } = useUniwind();
  return (
    <View className="flex-1">
      <View className="flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-[8px] px-4 h-12">
        <Icon as={SearchIcon} className="text-muted-foreground/70" size={16} />
        <Input
          key={theme}
          className="flex-1 text-[15px] leading-[22px] text-foreground border-0 shadow-none h-auto py-0 px-0"
          style={{ backgroundColor: "transparent" }}
          placeholder="Search movies, shows, anime..."
          placeholderTextColor={PLACEHOLDER}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!!value && (
          <TouchableOpacity
            onPress={() => onChangeText?.("")}
            hitSlop={8}
            accessibilityLabel="Clear search"
          >
            <Icon as={XIcon} className="text-muted-foreground/70" size={16} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default Search;
