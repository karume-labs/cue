import { FullscreenPhotoViewer } from "@/features/photo-viewer/FullscreenPhotoViewer";
import type { Movie } from "@/types/movie";

interface MediaPosterFocusProps {
  movie: Movie;
  onExit: () => void;
}

// True full screen poster: the photo fills the window edge to edge.
// Swipe, pinch or double tap to zoom, tap to hide the controls, Back exits.
export const MediaPosterFocus = ({ movie, onExit }: MediaPosterFocusProps) => {
  const previewUri =
    movie.medium_cover_image ||
    movie.small_cover_image ||
    movie.large_cover_image;
  const heroUri = movie.large_cover_image || movie.background_image;
  const uri = heroUri || previewUri;
  return (
    <FullscreenPhotoViewer
      visible={Boolean(uri)}
      photos={uri ? [uri] : []}
      fill
      onClose={onExit}
    />
  );
};
