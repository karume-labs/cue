import { type ComponentProps, useCallback, useEffect } from "react";
import type { TextInput } from "react-native";
import { useThemeColors } from "@/lib/use-theme-colors";
import { applySelectionForeground } from "~/modules/selection-color";

type SelectionChangeHandler = NonNullable<
  ComponentProps<typeof TextInput>["onSelectionChange"]
>;
type BlurHandler = NonNullable<ComponentProps<typeof TextInput>["onBlur"]>;

// Keeps selected text on the primary highlight readable. The native module
// watches the focused input, so the colour changes in the same frame as the
// selection instead of after the JS selection event arrives.
export const useSelectionForeground = (
  onSelectionChange?: SelectionChangeHandler,
  onBlur?: BlurHandler,
) => {
  const colors = useThemeColors();
  const foreground = colors.primaryForeground;
  useEffect(() => {
    applySelectionForeground(foreground);
  }, [foreground]);
  const handleSelectionChange = useCallback<SelectionChangeHandler>(
    (event) => {
      onSelectionChange?.(event);
    },
    [onSelectionChange],
  );
  const handleBlur = useCallback<BlurHandler>(
    (event) => {
      onBlur?.(event);
    },
    [onBlur],
  );
  return { onBlur: handleBlur, onSelectionChange: handleSelectionChange };
};
