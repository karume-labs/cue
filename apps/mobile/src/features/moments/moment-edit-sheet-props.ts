import type { Moment } from "@/stores/moments-store";

export interface MomentEditSheetProps {
  moment: Moment | null;
  /** True while a new video file is being cut for the edited range. */
  exporting?: boolean;
  message?: string | null;
  onClose: () => void;
  /** Saves the times and note, then opens the moment in the reel. */
  onPreview?: (id: string) => void;
  /** Cuts a new video file for the edited range. */
  onExport?: (
    moment: Moment,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
  /** Opens the photo editor at the edited start time. */
  onMakePhoto?: (
    moment: Moment,
    startSeconds: number,
    endSeconds: number,
    note?: string,
  ) => void;
}
