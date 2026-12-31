import { StatusBar } from "react-native";

// Hides or restores the system status and navigation bars (immersive mode).
export const setImmersive = (enabled: boolean): void => {
  StatusBar.setHidden(enabled, "fade");
  try {
    const SettingsPermission = require("~/modules/settings-permission").default;
    SettingsPermission.setImmersive?.(enabled);
  } catch {
    // Older native build without the helper: the status bar still changes.
  }
};
