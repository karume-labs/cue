import * as Brightness from "expo-brightness";
import { Platform } from "react-native";
import { VolumeManager } from "react-native-volume-manager";

import {
  restoreAndroidBrightness,
  type SavedLevels,
} from "@/features/player/lib/player-system-levels-helpers";

let levels: SavedLevels | null = null;
// Bumped on every save and restore so an older async read cannot fill in the
// levels of a later player session.
let generation = 0;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const readBrightness = async (): Promise<number | null> => {
  try {
    return await Brightness.getBrightnessAsync();
  } catch {
    return null;
  }
};

const readAndroidSystemBrightness = async (): Promise<{
  system: number | null;
  mode: Brightness.BrightnessMode | null;
}> => {
  if (Platform.OS !== "android") return { system: null, mode: null };
  try {
    const [system, mode] = await Promise.all([
      Brightness.getSystemBrightnessAsync(),
      Brightness.getSystemBrightnessModeAsync(),
    ]);
    return { system, mode };
  } catch {
    return { system: null, mode: null };
  }
};

const readVolume = async (): Promise<number | null> => {
  try {
    const value = await VolumeManager.getVolume();
    if (typeof value === "number") return value;
    return typeof value?.volume === "number" ? value.volume : null;
  } catch {
    return null;
  }
};

/** Remember the device levels before the player changes them. */
export const savePlayerSystemLevels = () => {
  generation += 1;
  const token = generation;
  const saved: SavedLevels = {
    brightness: null,
    systemBrightness: null,
    systemBrightnessMode: null,
    lastBrightness: null,
    volume: null,
    brightnessChanged: false,
    volumeChanged: false,
  };
  levels = saved;
  void readBrightness().then((value) => {
    if (token === generation && levels === saved && value != null) {
      saved.brightness = value;
    }
  });
  void readAndroidSystemBrightness().then(({ system, mode }) => {
    if (token === generation && levels === saved) {
      saved.systemBrightness = system;
      saved.systemBrightnessMode = mode;
    }
  });
  void readVolume().then((value) => {
    if (token === generation && levels === saved && value != null) {
      saved.volume = value;
    }
  });
};

export const markPlayerBrightnessChanged = (level: number) => {
  if (!levels) return;
  levels.brightnessChanged = true;
  levels.lastBrightness = clamp01(level);
};

export const markPlayerVolumeChanged = () => {
  if (levels) levels.volumeChanged = true;
};

/** Put back only the levels the player changed. Safe to call more than once. */
export const restorePlayerSystemLevels = () => {
  const saved = levels;
  levels = null;
  generation += 1;
  if (!saved) return;

  if (saved.brightnessChanged) {
    if (Platform.OS === "android") {
      void restoreAndroidBrightness(saved);
    } else if (saved.brightness != null) {
      Brightness.setBrightnessAsync(saved.brightness).catch(() => {});
    }
  }

  if (saved.volumeChanged && saved.volume != null) {
    VolumeManager.setVolume(saved.volume, {
      showUI: false,
      playSound: false,
    }).catch(() => {});
  }
};
