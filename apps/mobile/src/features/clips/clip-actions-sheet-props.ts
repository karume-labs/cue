import type { Clip } from "@/stores/clips-store";

export interface ClipActionsSheetProps {
  /** The clip the sheet acts on. `null` closes the sheet. */
  clip: Clip | null;
  categoryName?: string;
  /** Opens the clip in the reel. The row tap, repeated here. */
  onPlay: () => void;
  /** Copies the clip file to the gallery, or cuts it when it has no file yet. */
  onSave?: () => void;
  onEdit: () => void;
  onShare: () => void;
  onTag: () => void;
  onDelete: () => void;
  onClose: () => void;
}
