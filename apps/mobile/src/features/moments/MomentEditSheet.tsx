import { MomentEditSheetContent } from "@/features/moments/MomentEditSheetContent";
import {
  type MomentEditSheetProps,
  useMomentEditSheetState,
} from "@/features/moments/MomentEditSheetState";

// Edits a saved moment with the same layout and actions as the moment sheet in the
// player: the range, a note, preview, save changes, keep the moment without a
// new file, or save a photo from the moment. A saved video file is replaced only
// when Save cuts the new range.
export const MomentEditSheet = (props: MomentEditSheetProps) => {
  const state = useMomentEditSheetState(props);
  return <MomentEditSheetContent state={state} />;
};
