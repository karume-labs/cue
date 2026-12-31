import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { MomentActionsSheet } from "@/features/moments/MomentActionsSheet";
import { shareMoment } from "@/lib/share";
import type { Moment } from "@/stores/moments-store";

interface MomentsActionSheetProps {
  categoryName: (id?: string) => string | undefined;
  onPlay: (moment: Moment) => void;
  onSave: (moment: Moment) => void;
  onEdit: (moment: Moment) => void;
  onTag: (moment: Moment) => void;
  onDelete: (moment: Moment) => void;
}

export interface MomentsActionSheetHandle {
  openAction: (moment: Moment) => void;
}

export const MomentsActionSheet = forwardRef<
  MomentsActionSheetHandle,
  MomentsActionSheetProps
>(({ categoryName, onPlay, onSave, onEdit, onTag, onDelete }, ref) => {
  const [actionMoment, setActionMoment] = useState<Moment | null>(null);
  const actionsSheetRef = useRef<BottomSheetModal>(null);

  useImperativeHandle(ref, () => ({
    openAction: (moment) => {
      setActionMoment(moment);
      actionsSheetRef.current?.present();
    },
  }));

  return (
    <MomentActionsSheet
      ref={actionsSheetRef}
      moment={actionMoment}
      categoryName={categoryName(actionMoment?.categoryId)}
      onPlay={() => {
        if (actionMoment) onPlay(actionMoment);
      }}
      onSave={() => {
        if (actionMoment) onSave(actionMoment);
      }}
      onEdit={() => {
        if (actionMoment) onEdit(actionMoment);
      }}
      onShare={() => {
        if (actionMoment) void shareMoment(actionMoment);
      }}
      onTag={() => {
        if (actionMoment) onTag(actionMoment);
      }}
      onDelete={() => {
        if (actionMoment) onDelete(actionMoment);
      }}
      onClose={() => setActionMoment(null)}
    />
  );
});
