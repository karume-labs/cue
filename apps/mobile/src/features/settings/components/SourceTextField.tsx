import { TextInput } from "react-native";
import { PLACEHOLDER, PRIMARY } from "@/lib/colors";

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
}) => (
  <TextInput
    value={value}
    onChangeText={onChangeText}
    onLayout={onLayout}
    onFocus={onFocus}
    placeholder={placeholder}
    placeholderTextColor={PLACEHOLDER}
    selectionColor={PRIMARY}
    cursorColor={PRIMARY}
    autoCapitalize={autoCapitalize}
    autoCorrect={autoCorrect}
    keyboardType={keyboardType}
    secureTextEntry={secureTextEntry}
    accessibilityLabel={accessibilityLabel}
    className={`h-11 rounded-md bg-muted border border-border/60 px-3 text-foreground ${textClassName}`}
  />
);
