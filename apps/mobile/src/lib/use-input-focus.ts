import { type ComponentProps, useCallback, useState } from "react";
import type { TextInput } from "react-native";

type FocusHandler = NonNullable<ComponentProps<typeof TextInput>["onFocus"]>;
type BlurHandler = NonNullable<ComponentProps<typeof TextInput>["onBlur"]>;

// Tracks focus for inputs that paint their active border from state, while
// keeping the caller's own focus and blur callbacks.
export const useInputFocus = (onFocus?: FocusHandler, onBlur?: BlurHandler) => {
  const [focused, setFocused] = useState(false);
  const handleFocus = useCallback<FocusHandler>(
    (event) => {
      setFocused(true);
      onFocus?.(event);
    },
    [onFocus],
  );
  const handleBlur = useCallback<BlurHandler>(
    (event) => {
      setFocused(false);
      onBlur?.(event);
    },
    [onBlur],
  );
  return { focused, onBlur: handleBlur, onFocus: handleFocus };
};
