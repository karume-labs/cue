import * as Haptics from "expo-haptics";
import { useCallback, useRef } from "react";
import type { PressableProps } from "react-native";
import { useHelp } from "./HelpContext";
import type { HelpContent } from "./types";

export const HELP_ACTION_NAME = "showHelp";

type PressProps = Pick<
  PressableProps | import("react-native").TouchableOpacityProps,
  | "onPress"
  | "onPressIn"
  | "onLongPress"
  | "onAccessibilityAction"
  | "accessibilityActions"
  | "accessibilityHint"
>;

interface HelpPressOptions extends PressProps {
  help?: HelpContent | null;
}

/**
 * Shared long-press wiring for HelpTouchable and Button. A long press shows
 * the global label and stops the normal press from firing. When the caller
 * passes its own onLongPress, that action wins and help stays available from
 * the accessibility action ("What does this do?").
 */
export const useHelpPress = ({
  help,
  onPress,
  onPressIn,
  onLongPress,
  onAccessibilityAction,
  accessibilityActions,
  accessibilityHint,
}: HelpPressOptions) => {
  const { showHelp, openHelp } = useHelp();
  const longPressFired = useRef(false);

  const handlePressIn = useCallback(
    (event: Parameters<NonNullable<PressProps["onPressIn"]>>[0]) => {
      longPressFired.current = false;
      onPressIn?.(event);
    },
    [onPressIn],
  );

  const handleLongPress = useCallback(
    (event: Parameters<NonNullable<PressProps["onLongPress"]>>[0]) => {
      event.stopPropagation?.();
      longPressFired.current = true;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (onLongPress) {
        onLongPress(event);
        return;
      }
      if (help) showHelp(help);
    },
    [help, onLongPress, showHelp],
  );

  const handlePress = useCallback(
    (event: Parameters<NonNullable<PressProps["onPress"]>>[0]) => {
      if (longPressFired.current) {
        longPressFired.current = false;
        return;
      }
      onPress?.(event);
    },
    [onPress],
  );

  const handleAccessibilityAction = useCallback(
    (
      event: Parameters<NonNullable<PressProps["onAccessibilityAction"]>>[0],
    ) => {
      if (event.nativeEvent.actionName === HELP_ACTION_NAME && help) {
        openHelp(help);
        return;
      }
      onAccessibilityAction?.(event);
    },
    [help, onAccessibilityAction, openHelp],
  );

  const actions = help
    ? [
        ...(accessibilityActions ?? []),
        { name: HELP_ACTION_NAME, label: "What does this do?" },
      ]
    : accessibilityActions;

  const hint = help
    ? accessibilityHint && !accessibilityHint.includes(help.description)
      ? `${accessibilityHint} ${help.description}`
      : accessibilityHint
    : accessibilityHint;

  return {
    onPressIn: handlePressIn,
    onLongPress: help || onLongPress ? handleLongPress : undefined,
    onPress: handlePress,
    onAccessibilityAction:
      help || onAccessibilityAction ? handleAccessibilityAction : undefined,
    accessibilityActions: actions,
    accessibilityHint: hint ?? help?.description,
    longPressFired,
  };
};
