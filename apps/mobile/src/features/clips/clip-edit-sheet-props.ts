import type { Clip } from "@/stores/clips-store";

export interface ClipEditSheetProps {
  clip: Clip | null;
  /** True while a new video file is being cut for the edited range. */
  exporting?: boolean;
  message?: string | null;
  onClose: () => void;
  /** Saves the times and note, then opens the clip in the reel. */
  onPreview?: (id: string) => void;
  /** Cuts a new video file for the edited range. */
  onExport?: (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
  /** Opens the photo editor at the edited start time. */
  onMakePhoto?: (
    clip: Clip,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
}
