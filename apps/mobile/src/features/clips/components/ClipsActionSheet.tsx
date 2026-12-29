import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { ClipActionsSheet } from "@/features/clips/ClipActionsSheet";
import { shareClip } from "@/lib/share";
import type { Clip } from "@/stores/clips-store";

interface ClipsActionSheetProps {
  categoryName: (id?: string) => string | undefined;
  onPlay: (clip: Clip) => void;
  onSave: (clip: Clip) => void;
  onEdit: (clip: Clip) => void;
  onTag: (clip: Clip) => void;
  onDelete: (clip: Clip) => void;
}

export interface ClipsActionSheetHandle {
  openAction: (clip: Clip) => void;
}

export const ClipsActionSheet = forwardRef<
  ClipsActionSheetHandle,
  ClipsActionSheetProps
>(({ categoryName, onPlay, onSave, onEdit, onTag, onDelete }, ref) => {
  const [actionClip, setActionClip] = useState<Clip | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);

  useImperativeHandle(ref, () => ({
    openAction: (clip) => {
      setActionClip(clip);
      actionsSheetRef.current?.present();
    },
  }));

  return (
    <ClipActionsSheet
      ref={actionsSheetRef}
      clip={actionClip}
      categoryName={categoryName(actionClip?.categoryId)}
      onPlay={() => {
        if (actionClip) onPlay(actionClip);
      }}
      onSave={() => {
        if (actionClip) onSave(actionClip);
      }}
      onEdit={() => {
        if (actionClip) onEdit(actionClip);
      }}
      onShare={() => {
        if (actionClip) void shareClip(actionClip);
      }}
      onTag={() => {
        if (actionClip) onTag(actionClip);
      }}
      onDelete={() => {
        if (actionClip) onDelete(actionClip);
      }}
      onClose={() => setActionClip(null)}
    />
  );
});
