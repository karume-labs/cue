import { TextInput } from "react-native";
import { PLACEHOLDER } from "@/lib/colors";
import { useInputFocus } from "@/lib/use-input-focus";
import { useSelectionForeground } from "@/lib/use-selection-foreground";
import { useThemeColors } from "@/lib/use-theme-colors";

type TextInputProps = React.ComponentProps<typeof TextInput>;

interface SourceTextFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  onLayout: TextInputProps["onLayout"];
  onFocus: TextInputProps["onFocus"];
  placeholder: string;
  accessibilityLabel: string;
  textClassName: string;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoCorrect?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
  secureTextEntry?: boolean;
}

export const SourceTextField: React.FC<SourceTextFieldProps> = ({
  value,
  onChangeText,
  onLayout,
  onFocus,
  placeholder,
  accessibilityLabel,
  textClassName,
  autoCapitalize,
  autoCorrect,
  keyboardType,
  secureTextEntry,
}) => {
  const colors = useThemeColors();
  const selectionHandlers = useSelectionForeground();
  const focusHandlers = useInputFocus(onFocus, selectionHandlers.onBlur);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      onLayout={onLayout}
      onFocus={focusHandlers.onFocus}
      placeholder={placeholder}
      placeholderTextColor={PLACEHOLDER}
      selectionColor={colors.primary}
      cursorColor={colors.primary}
      onBlur={focusHandlers.onBlur}
      onSelectionChange={selectionHandlers.onSelectionChange}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      accessibilityLabel={accessibilityLabel}
      className={`h-11 rounded-md bg-muted border ${focusHandlers.focused ? "border-primary" : "border-border/60"} px-3 text-foreground ${textClassName}`}
    />
  );
};
