import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUniwind } from "uniwind";
import { useThemeColors } from "@/lib/use-theme-colors";
import type { Movie } from "@/types/movie";

// Hero art height follows the current window, so it fits portrait phones,
// short landscape screens and tablets alike.
export const heroHeightFor = (windowHeight: number): number =>
  Math.round(windowHeight * 0.72);

export interface MediaHeroProps {
  movie: Movie;
}

export const useMediaHeroState = ({ movie }: MediaHeroProps) => {
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isLight = theme === "light";
  // The title block sits at the top of the art; on a short window the hero
  // grows so the whole block still fits over the picture. The poster starts
  // below the status bar so its top is not cut off at the screen edge.
  const titleTop = insets.top + 68;
  const heroImageTop = insets.top + 16;
  const heroImageHeight = Math.max(heroHeightFor(height), titleTop + 148);
  const heroHeight = heroImageHeight + heroImageTop;

  const releaseYear = movie.year ? movie.year.toString() : "";
  const runtimeFormatted =
    movie.runtime >= 60
      ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
      : movie.runtime > 0
        ? `${movie.runtime}m`
        : movie.mediaType === "tv"
          ? "Series"
          : "";
  const genres = movie.genres || [];
  // The grid already loaded the medium poster, so it shows at once as the
  // base layer. The larger poster draws over it when it finishes loading.
  const previewUri =
    movie.medium_cover_image ||
    movie.small_cover_image ||
    movie.large_cover_image;
  const heroUri = movie.large_cover_image || movie.background_image;
  return {
    colors,
    genres,
    heroHeight,
    heroImageHeight,
    heroImageTop,
    heroUri,
    isLight,
    movie,
    previewUri,
    releaseYear,
    runtimeFormatted,
    titleTop,
  };
};
