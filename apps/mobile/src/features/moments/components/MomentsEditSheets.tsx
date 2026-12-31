import { MomentEditSheet } from "@/features/moments/MomentEditSheet";
import type { useMomentEditFlow } from "@/features/moments/use-moment-edit-flow";
import type { useMomentPhotoFlow } from "@/features/moments/use-moment-photo-flow";
import { PhotoSheet } from "@/features/player/components/PhotoSheet";

type PhotoSheetProps = React.ComponentProps<typeof PhotoSheet>;

interface MomentsEditSheetsProps {
  edit: ReturnType<typeof useMomentEditFlow>;
  photo: ReturnType<typeof useMomentPhotoFlow>;
  initialFontSize: PhotoSheetProps["initialFontSize"];
  initialColor: PhotoSheetProps["initialColor"];
  initialPosition: PhotoSheetProps["initialPosition"];
  initialBackgroundOpacity: PhotoSheetProps["initialBackgroundOpacity"];
  onPreview: (id: string) => void;
  onMakePhoto: React.ComponentProps<typeof MomentEditSheet>["onMakePhoto"];
}

export const MomentsEditSheets: React.FC<MomentsEditSheetsProps> = ({
  edit,
  photo,
  initialFontSize,
  initialColor,
  initialPosition,
  initialBackgroundOpacity,
  onPreview,
  onMakePhoto,
}) => (
  <>
    <MomentEditSheet
      moment={edit.editingMoment}
      exporting={edit.editExporting}
      message={edit.editMessage}
      onClose={edit.closeEdit}
      onPreview={onPreview}
      onExport={edit.exportEdit}
      onMakePhoto={onMakePhoto}
    />

    {photo.photoTarget && (
      <PhotoSheet
        frameTime={photo.photoTarget.frameTime}
        cues={photo.photoCues}
        initialFontSize={initialFontSize}
        initialColor={initialColor}
        initialPosition={initialPosition}
        initialBackgroundOpacity={initialBackgroundOpacity}
        exporting={photo.photoExporting}
        message={photo.photoMessage}
        onClose={photo.closePhoto}
        onSave={photo.handleSavePhoto}
        onAddToCarousel={photo.addToCarousel}
      />
    )}
  </>
);
