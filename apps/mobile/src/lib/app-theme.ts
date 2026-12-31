import { Uniwind } from "uniwind";
import type { ThemeMode } from "@/features/shared/store/types";

// Device mode leaves Uniwind adaptive, so it follows the phone's light or dark
// setting. Dark and light set the matching Uniwind theme.
export const applyAppTheme = (mode: ThemeMode): void => {
  if (mode === "device") {
    if (!Uniwind.hasAdaptiveThemes) Uniwind.setTheme("system");
    return;
  }
  if (Uniwind.hasAdaptiveThemes || Uniwind.currentTheme !== mode) {
    Uniwind.setTheme(mode);
  }
};
