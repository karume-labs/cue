import { PhotoSheetContent } from "@/features/player/components/PhotoSheetContent";
import {
  type PhotoSheetProps,
  usePhotoSheetState,
} from "@/features/player/components/PhotoSheetState";

// The photo editor: one frame from the player, its subtitle lines picked and
// styled, then saved as a photo with the Cue and Karume Labs logos. The sheet
// sits over the player, so the frame stays visible behind it.
export const PhotoSheet = (props: PhotoSheetProps) => {
  const state = usePhotoSheetState(props);
  return <PhotoSheetContent state={state} />;
};

PhotoSheet.displayName = "PhotoSheet";
