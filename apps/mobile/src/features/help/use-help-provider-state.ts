import { useMemo } from "react";
import type {
  HelpContextValue,
  HelpProviderProps,
  HelpTip,
} from "@/features/help/help-context";
import { useHelpProviderStatePart } from "@/features/help/use-use-help-provider-state-part";
import { tabBarSpace } from "@/lib/constants";

export {
  HELP_TIP_MS,
  HelpContext,
  TIP_RADIUS,
  useHelp,
  useHelpOpen,
} from "@/features/help/help-context";
export type { HelpContextValue, HelpProviderProps, HelpTip };

export const useHelpProviderState = (props: HelpProviderProps) => {
  const { children } = props;
  const useHelpProviderStatePartResult = useHelpProviderStatePart();
  const { tip, dialog, progress } = useHelpProviderStatePartResult;
  const { pathname, insets, colors } = useHelpProviderStatePartResult;
  const { height, width, sideRail } = useHelpProviderStatePartResult;
  const { clearTip, showHelp, openHelp } = useHelpProviderStatePartResult;
  const { openTipDialog, closeDialog } = useHelpProviderStatePartResult;
  const helpOpen = tip !== null || dialog !== null;
  const value = useMemo(
    () => ({ showHelp, openHelp, helpOpen }),
    [showHelp, openHelp, helpOpen],
  );

  // Ride above the tab bar on tab screens and above the player's bottom bar in
  // the player. Every offset includes the safe area, so the label never sits
  // under the system bars.
  const inPlayer = pathname.startsWith("/player");
  const isTabScreen =
    pathname.startsWith("/discover") ||
    pathname.startsWith("/library") ||
    pathname.startsWith("/moments") ||
    pathname.startsWith("/settings");
  const tipBottom = inPlayer
    ? insets.bottom + 148
    : isTabScreen
      ? tabBarSpace(insets.bottom, sideRail)
      : insets.bottom + 24;

  const dialogScrollMax = Math.max(
    120,
    Math.min(420, height - insets.top - insets.bottom - 220),
  );
  return {
    children,
    clearTip,
    closeDialog,
    colors,
    dialog,
    dialogScrollMax,
    height,
    insets,
    openTipDialog,
    progress,
    tip,
    tipBottom,
    value,
    width,
  };
};
