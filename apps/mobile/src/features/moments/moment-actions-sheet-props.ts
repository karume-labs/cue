import type { Moment } from "@/stores/moments-store";

export interface MomentActionsSheetProps {
  /** The moment the sheet acts on. `null` closes the sheet. */
  moment: Moment | null;
  categoryName?: string;
  /** Opens the moment in the reel. The row tap, repeated here. */
  onPlay: () => void;
  /** Copies the moment file to the gallery, or cuts it when it has no file yet. */
  onSave?: () => void;
  onEdit: () => void;
  onShare: () => void;
  onTag: () => void;
  onDelete: () => void;
  onClose: () => void;
}
