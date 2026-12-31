import { PhotoSheet } from "@/features/player/components/PhotoSheet";
import type { usePlayerPhotoFlow } from "@/features/player/hooks/use-player-photo-flow";
import type { useSubtitleSession } from "@/features/player/hooks/use-subtitle-session";

interface PlayerPhotoSheetProps {
  photo: ReturnType<typeof usePlayerPhotoFlow>;
  cues: ReturnType<typeof useSubtitleSession>["subtitleCues"];
  subtitlePrefs: ReturnType<typeof useSubtitleSession>["subtitlePrefs"];
}

export const PlayerPhotoSheet: React.FC<PlayerPhotoSheetProps> = ({
  photo,
  cues,
  subtitlePrefs,
}) => {
  if (photo.photoFrameTime == null) return null;

  return (
    <PhotoSheet
      frameTime={photo.photoFrameTime}
      cues={cues}
      initialFontSize={subtitlePrefs.fontSize}
      initialColor={subtitlePrefs.color}
      initialPosition={subtitlePrefs.position}
      initialBackgroundOpacity={subtitlePrefs.backgroundOpacity}
      exporting={photo.photoExporting}
      message={photo.photoMessage}
      onClose={photo.closePhoto}
      onSave={photo.savePhoto}
      onAddToCarousel={photo.addToCarousel}
    />
  );
};
