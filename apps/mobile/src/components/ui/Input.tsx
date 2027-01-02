import type React from "react";
import {
  Platform,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import { useInputFocus } from "@/lib/use-input-focus";
import { useSelectionForeground } from "@/lib/use-selection-foreground";
import { useThemeColors } from "@/lib/use-theme-colors";
import { cn } from "@/lib/utils";

const Input: React.FC<
  TextInputProps & React.RefAttributes<TextInputInstance>
> = ({
  className,
  placeholderClassName,
  selectionColor,
  cursorColor,
  onFocus,
  onBlur,
  onSelectionChange,
  ...props
}) => {
  const colors = useThemeColors();
  const selectionHandlers = useSelectionForeground(onSelectionChange, onBlur);
  const focusHandlers = useInputFocus(onFocus, selectionHandlers.onBlur);
  const primary = colors.primary;
  return (
    <TextInput
      className={cn(
        "bg-input/30 border-input text-foreground flex min-h-12 w-full min-w-0 flex-row items-center rounded-xs border px-3 py-1 text-[15px] leading-[22px] shadow-sm shadow-black/5",
        focusHandlers.focused && "border-primary",
        props.editable === false &&
          cn(
            "opacity-50",
            Platform.select({
              web: "disabled:pointer-events-none disabled:cursor-not-allowed",
            }),
          ),
        Platform.select({
          web: cn(
            "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground outline-none transition-[color,box-shadow]",
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
            "aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          ),
          // The placeholder colour comes from the placeholderTextColor prop.
          // The class variant did not paint on the light theme.
          native: "",
        }),
        className,
      )}
      // The caret and the selection follow the theme primary colour on every
      // text field in the app.
      selectionColor={selectionColor ?? primary}
      cursorColor={cursorColor ?? primary}
      onFocus={focusHandlers.onFocus}
      onBlur={focusHandlers.onBlur}
      onSelectionChange={selectionHandlers.onSelectionChange}
      {...props}
    />
  );
};

export { Input };
