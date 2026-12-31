export interface MomentSheetProps {
  startSeconds: number;
  endSeconds: number | null;
  /** Where the picture is now, for "Set end here". */
  currentTime: number;
  duration: number;
  exporting?: boolean;
  /** True while the moment plays back as a preview. */
  previewing?: boolean;
  message?: string | null;
  /** What the user wrote about the moment; kept for both ways of saving it. */
  note: string;
  onNoteChange: (note: string) => void;
  onAdjustStart: (delta: number) => void;
  onAdjustEnd: (delta: number) => void;
  onSetEndHere: () => void;
  onPreview: () => void;
  onExport: () => void;
  /** Keeps the moment and its note, without cutting a file out of the video. */
  onSave: () => void;
  /** Opens the photo editor at the current moment. */
  onMakePhoto?: () => void;
  /** Hides the sheet and lets the recording run in the player. */
  onMinimise: () => void;
  /** Leaves the editor and throws the marked range away. */
  onCancel: () => void;
  onClose: () => void;
}
