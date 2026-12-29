import type React from "react";
import { TouchableOpacity, type TouchableOpacityProps } from "react-native";
import type { HelpContent } from "@/features/help/types";
import { useHelpPress } from "@/features/help/use-help-press";

export interface HelpTouchableProps extends TouchableOpacityProps {
  /** Name and description shown on long press. */
  help?: HelpContent | null;
}

/**
 * The one icon-button wrapper for the app. It behaves like TouchableOpacity
 * and adds the shared long-press label and help dialog. A caller's own
 * onLongPress still runs when it is passed; help then stays on the
 * accessibility action.
 */
const HelpTouchable: React.FC<HelpTouchableProps> = ({
  help,
  onPress,
  onPressIn,
  onLongPress,
  onAccessibilityAction,
  accessibilityActions,
  accessibilityHint,
  delayLongPress,
  focusable = true,
  ...rest
}) => {
  const press = useHelpPress({
    help,
    onPress,
    onPressIn,
    onLongPress,
    onAccessibilityAction,
    accessibilityActions,
    accessibilityHint,
  });

  return (
    <TouchableOpacity
      {...rest}
      onPress={press.onPress}
      onPressIn={press.onPressIn}
      onLongPress={press.onLongPress}
      onAccessibilityAction={press.onAccessibilityAction}
      accessibilityActions={press.accessibilityActions}
      accessibilityHint={press.accessibilityHint}
      delayLongPress={delayLongPress ?? 500}
      focusable={focusable}
      accessibilityLabel={rest.accessibilityLabel ?? help?.label}
    />
  );
};

export { HelpTouchable };
