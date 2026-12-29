import { ClipEditSheet } from "@/features/clips/ClipEditSheet";
import type { useClipEditFlow } from "@/features/clips/use-clip-edit-flow";
import type { useClipPhotoFlow } from "@/features/clips/use-clip-photo-flow";
import { PhotoSheet } from "@/features/player/components/PhotoSheet";

type PhotoSheetProps = React.ComponentProps<typeof PhotoSheet>;

interface ClipsEditSheetsProps {
  edit: ReturnType<typeof useClipEditFlow>;
  photo: ReturnType<typeof useClipPhotoFlow>;
  initialFontSize: PhotoSheetProps["initialFontSize"];
  initialColor: PhotoSheetProps["initialColor"];
  initialPosition: PhotoSheetProps["initialPosition"];
  initialBackgroundOpacity: PhotoSheetProps["initialBackgroundOpacity"];
  onPreview: (id: string) => void;
  onMakePhoto: React.ComponentProps<typeof ClipEditSheet>["onMakePhoto"];
}

export const ClipsEditSheets: React.FC<ClipsEditSheetsProps> = ({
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
    <ClipEditSheet
      clip={edit.editingClip}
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
      />
    )}
  </>
);
