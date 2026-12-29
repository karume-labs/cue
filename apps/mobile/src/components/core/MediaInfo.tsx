import type { ReactNode } from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { formatRating } from "@/lib/format";
import { router } from "@/lib/navigation";
import type { Movie } from "@/types/movie";

type MediaInfoMovie = Pick<
  Movie,
  | "id"
  | "title"
  | "mediaType"
  | "tmdbId"
  | "medium_cover_image"
  | "small_cover_image"
  | "year"
  | "rating"
>;

interface MediaInfoProps {
  movie: MediaInfoMovie;
  /** Episode or file label under the title, e.g. S01E02. */
  label?: string;
  /** Extra line under the title instead of the default year / rating. */
  meta?: string;
  /** Action buttons shown on the right side of the row. */
  trailing?: ReactNode;
  /** Size of the poster, in pixels. */
  posterWidth?: number;
}

// Shared title block for horizontal media cards: poster, title, label, meta.
// The poster and the title always open the title's detail screen.
export const MediaInfo = ({
  movie,
  label,
  meta,
  trailing,
  posterWidth = 64,
}: MediaInfoProps) => {
  const cover = movie.medium_cover_image || movie.small_cover_image;
  const openDetail = () =>
    router.push(`/media/${movie.mediaType}/${movie.tmdbId}`);
  const rating = formatRating(movie.rating);
  const metaParts = [
    movie.year ? String(movie.year) : "",
    movie.mediaType === "tv" ? "TV" : "Movie",
    rating ? `★ ${rating}` : "",
  ].filter(Boolean);

  return (
    // Poster, title and buttons all start at the top edge of the row.
    <View className="flex-row items-start gap-3">
      <TouchableOpacity
        onPress={openDetail}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Open ${movie.title}`}
      >
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={{
              width: posterWidth,
              height: Math.round(posterWidth * 1.5),
            }}
            className="rounded-md bg-muted"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: posterWidth,
              height: Math.round(posterWidth * 1.5),
            }}
            className="rounded-md bg-muted"
          />
        )}
      </TouchableOpacity>
      <View className="flex-1">
        <TouchableOpacity
          onPress={openDetail}
          activeOpacity={0.8}
          accessibilityRole="link"
          accessibilityLabel={`Open ${movie.title}`}
        >
          <Text
            numberOfLines={1}
            className="text-[17px] leading-[24px] font-bold text-foreground"
          >
            {movie.title}
          </Text>
        </TouchableOpacity>
        {label ? (
          <Text
            numberOfLines={1}
            className="text-[13px] leading-[18px] text-primary font-semibold mt-0.5"
          >
            {label}
          </Text>
        ) : null}
        <Text
          numberOfLines={1}
          className="text-[13px] leading-[18px] text-muted-foreground mt-0.5"
        >
          {meta ?? metaParts.join(" · ")}
        </Text>
      </View>
      {trailing ? (
        <View className="flex-row items-center gap-2">{trailing}</View>
      ) : null}
    </View>
  );
};
