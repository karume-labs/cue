import type { SubtitleCue } from "@/lib/subtitles";
import type { PhotoSubtitleOptions } from "@/services/moments/moment-service";

export interface PhotoSheetProps {
  /** The moment the photo is taken from. */
  frameTime: number;
  cues: SubtitleCue[];
  initialFontSize: number;
  initialColor: string;
  initialPosition: number;
  initialBackgroundOpacity: number;
  exporting?: boolean;
  message?: string | null;
  onSave: (options: PhotoSubtitleOptions) => void;
  /** Adds this styled screenshot to the carousel being built. */
  onAddToCarousel?: (options: PhotoSubtitleOptions) => void;
  onClose: () => void;
}

export const STEP_SECONDS = 0.5;

export const MAX_OFFSET = 8;

export const roundOffset = (value: number) =>
  Math.round(value / STEP_SECONDS) * STEP_SECONDS;
