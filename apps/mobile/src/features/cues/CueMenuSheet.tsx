import { CueMenuSheetContent } from "@/features/cues/CueMenuSheetContent";
import { useCueMenuSheetState } from "@/features/cues/CueMenuSheetState";

// The Cue long-press menu, in the app's own sheet instead of a system alert.
// The sheet shows the title, then "Not interested" hides the Cue and the same
// sheet offers Undo. The actions stay at the bottom of the sheet, with a
// divider between the primary action and the other ones, and the destructive
// action is dimmed instead of red.
export const CueMenuSheet = () => {
  const state = useCueMenuSheetState();
  return <CueMenuSheetContent state={state} />;
};
