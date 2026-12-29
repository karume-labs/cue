import * as Haptics from "expo-haptics";
import { useCallback, useRef } from "react";
import type { PressableProps } from "react-native";
import { useHelp } from "@/features/help/help-context";
import type { HelpContent } from "@/features/help/types";
import { useAppStore } from "@/features/shared/store/use-app-store";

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
  const helpersEnabled = useAppStore(
    (state) => state.settings.helpersEnabled !== false,
  );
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
      if (!helpersEnabled) {
        if (!onLongPress) return;
        event.stopPropagation?.();
        longPressFired.current = true;
        onLongPress(event);
        return;
      }
      event.stopPropagation?.();
      longPressFired.current = true;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (onLongPress) {
        onLongPress(event);
        return;
      }
      if (help) showHelp(help);
    },
    [help, onLongPress, showHelp, helpersEnabled],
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
      if (
        helpersEnabled &&
        event.nativeEvent.actionName === HELP_ACTION_NAME &&
        help
      ) {
        openHelp(help);
        return;
      }
      onAccessibilityAction?.(event);
    },
    [help, onAccessibilityAction, openHelp, helpersEnabled],
  );

  const actions =
    helpersEnabled && help
      ? [
          ...(accessibilityActions ?? []),
          { name: HELP_ACTION_NAME, label: "What does this do?" },
        ]
      : accessibilityActions;

  const hint =
    helpersEnabled && help
      ? accessibilityHint && !accessibilityHint.includes(help.description)
        ? `${accessibilityHint} ${help.description}`
        : accessibilityHint
      : accessibilityHint;

  return {
    onPressIn: handlePressIn,
    onLongPress:
      onLongPress || (helpersEnabled && help) ? handleLongPress : undefined,
    onPress: handlePress,
    onAccessibilityAction:
      (helpersEnabled && help) || onAccessibilityAction
        ? handleAccessibilityAction
        : undefined,
    accessibilityActions: actions,
    accessibilityHint: hint ?? (helpersEnabled ? help?.description : undefined),
    longPressFired,
  };
};
