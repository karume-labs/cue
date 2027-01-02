import { type ToastKind, toast } from "@/features/shared/store/toast-store";

export interface UndoRedoToastOptions {
  /** Toast after the action that just ran. */
  message: string;
  kind?: ToastKind;
  /** Toast after Undo brings back the earlier state. */
  undoneMessage: string;
  undoneKind?: ToastKind;
  /** Runs when the Undo button is pressed. */
  onUndo: () => void;
  /** Runs when the Redo button is pressed. */
  onRedo: () => void;
}

// A toast whose action flips between Undo and Redo forever: Undo changes the
// state back and shows a Redo toast, and Redo changes it again and shows Undo.
export const toastUndoRedo = ({
  message,
  kind = "info",
  undoneMessage,
  undoneKind = "info",
  onUndo,
  onRedo,
}: UndoRedoToastOptions): void => {
  const showUndo = () => {
    toast(message, kind, {
      label: "Undo",
      onPress: () => {
        onUndo();
        showRedo();
      },
    });
  };
  const showRedo = () => {
    toast(undoneMessage, undoneKind, {
      label: "Redo",
      onPress: () => {
        onRedo();
        showUndo();
      },
    });
  };
  showUndo();
};
