import * as Brightness from "expo-brightness";

export interface SavedLevels {
  brightness: number | null;
  // Android only: the device brightness and its mode before the player opened.
  systemBrightness: number | null;
  systemBrightnessMode: Brightness.BrightnessMode | null;
  // The last brightness the player applied, 0-1.
  lastBrightness: number | null;
  volume: number | null;
  brightnessChanged: boolean;
  volumeChanged: boolean;
}

export const restoreAndroidBrightness = async (saved: SavedLevels) => {
  try {
    await Brightness.restoreSystemBrightnessAsync();
    const originalMode = saved.systemBrightnessMode;
    const originalSystem = saved.systemBrightness;
    const playedLevel = saved.lastBrightness;
    if (originalMode == null) return;

    const currentMode = await Brightness.getSystemBrightnessModeAsync();
    if (currentMode !== originalMode) {
      await Brightness.setSystemBrightnessModeAsync(originalMode);
    }
    // Automatic brightness owns the level itself; only the mode needs to go
    // back. A manual level is restored when the skin copied the override.
    if (originalMode !== Brightness.BrightnessMode.MANUAL) return;
    if (originalSystem == null || playedLevel == null) return;
    if (Math.abs(originalSystem - playedLevel) <= 0.02) return;

    const currentSystem = await Brightness.getSystemBrightnessAsync();
    if (Math.abs(currentSystem - playedLevel) > 0.03) return;
    await Brightness.setSystemBrightnessAsync(originalSystem);
  } catch {
    // Without the system-settings grant only the window override is cleared.
  }
};
