import { SearchIcon, X as XIcon } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { type TextInput, View } from "react-native";
import { useUniwind } from "uniwind";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PLACEHOLDER } from "@/lib/colors";

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
  /** Called when the keyboard search key is pressed. */
  onSubmit?: () => void;
}

/**
 * The one search input. The Search page and the other search fields use it, so
 * the placeholder, the clear button and the theme behaviour cannot drift.
 * The box is the root: an extra wrapper with `flex-1` around it took the height
 * from the text and squeezed the field to about 34 dp.
 */
export const SearchField = ({
  value,
  onChangeText,
  autoFocus,
  placeholder = "Search movies, shows, anime...",
  onSubmit,
}: SearchFieldProps) => {
  // A theme switch does not repaint the native placeholder, so the field is
  // rebuilt when the theme changes.
  const { theme } = useUniwind();
  const inputRef = useRef<TextInput>(null);
  // Focus after the first layout so the keyboard opens with the screen.
  useEffect(() => {
    if (!autoFocus) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [autoFocus]);
  return (
    <View className="flex-1 flex-row gap-3 items-center bg-muted/50 border border-border/60 rounded-xs px-4 h-12">
      <Icon as={SearchIcon} className="text-muted-foreground/70" size={16} />
      <Input
        ref={inputRef}
        key={theme}
        className="flex-1 text-[15px] leading-[22px] text-foreground border-0 shadow-none h-auto py-0 px-0"
        style={{ backgroundColor: "transparent" }}
        placeholder={placeholder}
        placeholderTextColor={PLACEHOLDER}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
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
