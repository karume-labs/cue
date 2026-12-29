import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import type { HelpContent } from "@/features/help/types";

/** How long a long-press label stays on screen. */
export const HELP_TIP_MS = 5000;

// Matches the rounded-md pill below, so the outline follows its own edge.
export const TIP_RADIUS = 14;

export interface HelpTip {
  content: HelpContent;
  /** Changes on every long press, so a repeat press restarts the entry. */
  key: number;
}

export interface HelpContextValue {
  /** Shows the timed label. A new call replaces the current label. */
  showHelp: (content: HelpContent) => void;
  /** Opens the help dialog right away (screen reader custom action). */
  openHelp: (content: HelpContent) => void;
  /** True while the label or its dialog is open. */
  helpOpen: boolean;
}

export const HelpContext = createContext<HelpContextValue | null>(null);

/** True while a help label or the help dialog is open. */
export const useHelpOpen = (): boolean => {
  const value = useContext(HelpContext);
  return value?.helpOpen ?? false;
};

export const useHelp = (): HelpContextValue => {
  const value = useContext(HelpContext);
  if (!value) {
    // A screen outside the provider still works; it just has no overlay.
    return {
      showHelp: () => {},
      openHelp: () => {},
      helpOpen: false,
    };
  }
  return value;
};

export interface HelpProviderProps {
  children: ReactNode;
}
