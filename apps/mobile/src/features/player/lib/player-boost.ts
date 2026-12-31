import * as Brightness from "expo-brightness";
import { VolumeManager } from "react-native-volume-manager";
import { create } from "zustand";
import {
  clampBoostPercent,
  isBoostPercent,
} from "@/features/player/lib/player-boost-values";
import {
  markPlayerBrightnessChanged,
  markPlayerVolumeChanged,
} from "@/features/player/lib/player-system-levels";
import { storage } from "@/features/shared/store/storage";

export const BOOST_WARNING_KEY = "player-boost-warning-seen";

interface PlayerBoostState {
  brightnessPercent: number;
  volumePercent: number;
  warningVisible: boolean;
  init: (brightnessPercent: number, volumePercent: number) => void;
  setBrightness: (percent: number) => void;
  setVolume: (percent: number) => void;
  setWarningVisible: (visible: boolean) => void;
  reset: () => void;
}

export const usePlayerBoostStore = create<PlayerBoostState>((set) => ({
  brightnessPercent: 100,
  volumePercent: 100,
  warningVisible: false,
  init: (brightnessPercent, volumePercent) =>
    set({
      brightnessPercent: clampBoostPercent(brightnessPercent),
      volumePercent: clampBoostPercent(volumePercent),
      warningVisible: false,
    }),
  setBrightness: (percent) =>
    set({ brightnessPercent: clampBoostPercent(percent) }),
  setVolume: (percent) => set({ volumePercent: clampBoostPercent(percent) }),
  setWarningVisible: (visible) => set({ warningVisible: visible }),
  reset: () =>
    set({
      brightnessPercent: 100,
      volumePercent: 100,
      warningVisible: false,
    }),
}));

let initGeneration = 0;
let warningSeen: boolean | null = null;

const hasSeenWarning = () => {
  if (warningSeen != null) return warningSeen;
  try {
    warningSeen = storage.getString(BOOST_WARNING_KEY) === "1";
  } catch {
    warningSeen = false;
  }
  return warningSeen;
};

const markWarningSeen = () => {
  warningSeen = true;
  try {
    storage.set(BOOST_WARNING_KEY, "1");
  } catch {
    // A storage error only means the warning can show again next time.
  }
};

const showWarningIfNeeded = () => {
  if (hasSeenWarning()) return;
  const state = usePlayerBoostStore.getState();
  if (state.warningVisible) return;
  if (
    isBoostPercent(state.brightnessPercent) ||
    isBoostPercent(state.volumePercent)
  ) {
    state.setWarningVisible(true);
  }
};

/** Read the device levels once when the player opens. */
export const initPlayerBoostFromSystem = async () => {
  const token = ++initGeneration;
  try {
    const [brightness, volumeResult] = await Promise.all([
      Brightness.getBrightnessAsync(),
      VolumeManager.getVolume(),
    ]);
    if (token !== initGeneration) return;
    const volume =
      typeof volumeResult === "number"
        ? volumeResult
        : (volumeResult?.volume ?? 1);
    usePlayerBoostStore.getState().init(brightness * 100, volume * 100);
  } catch (e) {
    console.warn("Failed to initialize player levels", e);
  }
};

export const setPlayerVolumePercent = (value: number) => {
  const percent = clampBoostPercent(value);
  usePlayerBoostStore.getState().setVolume(percent);
  markPlayerVolumeChanged();
  // The device volume stops at 100%. The video gain handles the rest.
  VolumeManager.setVolume(Math.min(1, percent / 100)).catch(() => {});
  if (isBoostPercent(percent)) showWarningIfNeeded();
};

export const setPlayerBrightnessPercent = (value: number) => {
  const percent = clampBoostPercent(value);
  usePlayerBoostStore.getState().setBrightness(percent);
  const level = Math.min(1, percent / 100);
  markPlayerBrightnessChanged(level);
  Brightness.setBrightnessAsync(level).catch(() => {});
  if (isBoostPercent(percent)) showWarningIfNeeded();
};

export const keepPlayerBoost = () => {
  markWarningSeen();
  usePlayerBoostStore.getState().setWarningVisible(false);
};

export const revertPlayerBoost = () => {
  markWarningSeen();
  const state = usePlayerBoostStore.getState();
  if (state.volumePercent > 100) setPlayerVolumePercent(100);
  if (state.brightnessPercent > 100) setPlayerBrightnessPercent(100);
  state.setWarningVisible(false);
};

export const resetPlayerBoost = () => {
  initGeneration += 1;
  usePlayerBoostStore.getState().reset();
};
