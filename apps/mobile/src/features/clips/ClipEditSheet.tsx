import { ClipEditSheetContent } from "@/features/clips/ClipEditSheetContent";
import {
  type ClipEditSheetProps,
  useClipEditSheetState,
} from "@/features/clips/ClipEditSheetState";

// Edits a saved clip with the same layout and actions as the clip sheet in the
// player: the range, a note, preview, save changes, keep the moment without a
// new file, or save a photo from the clip. A saved video file is replaced only
// when Save cuts the new range.
export const ClipEditSheet = (props: ClipEditSheetProps) => {
  const state = useClipEditSheetState(props);
  return <ClipEditSheetContent state={state} />;
};
