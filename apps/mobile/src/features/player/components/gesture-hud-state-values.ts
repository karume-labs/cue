import {
  Sun,
  SunDim,
  SunMedium,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react-native";

export type GestureHudSide = "brightness" | "volume";

export interface GestureHudProps {
  side: GestureHudSide;
  percent: number;
  visible: boolean;
  onPercentChange?: (percent: number) => void;
  onInteract?: () => void;
  onRequestHide?: () => void;
  /** Sends a short line to the player's note after a mute or dim tap. */
  onAnnounce?: (message: string) => void;
}

export const TRACK_HEIGHT = 100;

export const KNOB_SIZE = 14;

export const DIM_PERCENT = 5;

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const iconForLevel = (
  side: GestureHudSide,
  percent: number,
): typeof Sun => {
  if (side === "brightness") {
    if (percent <= DIM_PERCENT) return SunDim;
    if (percent <= 66) return SunMedium;
    return Sun;
  }
  if (percent <= 1) return VolumeX;
  if (percent <= 100) return Volume1;
  return Volume2;
};
