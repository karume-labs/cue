import { View } from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Text } from "@/components/ui/Text";
import type { useMediaHeroState } from "@/features/media/components/use-media-hero-state";

interface MediaHeroContentPart2Props {
  state: ReturnType<typeof useMediaHeroState>;
}

export const MediaHeroContentPart2 = ({
  state,
}: MediaHeroContentPart2Props) => {
  const { genres, isLight, movie, releaseYear, runtimeFormatted, titleTop } =
    state;
  return (
    <View
      className="absolute left-0 right-0 px-5"
      style={{ top: titleTop, zIndex: 5 }}
    >
      <View className="flex-row items-center gap-2 mb-2">
        <RatingBadge rating={movie.rating} />
        <Text
          className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/70" : "text-white/50"}`}
        >
          {releaseYear}
        </Text>
        <Text
          className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/40" : "text-white/30"}`}
        >
          •
        </Text>
        <Text
          className={`text-[13px] leading-[18px] ${isLight ? "text-foreground/70" : "text-white/50"}`}
        >
          {runtimeFormatted}
        </Text>
      </View>

      <Text
        className={`font-bold mb-3 ${isLight ? "text-foreground" : "text-white"}`}
        style={{ fontSize: 28, lineHeight: 34 }}
        numberOfLines={3}
      >
        {movie.title}
      </Text>

      <View className="flex-row flex-wrap gap-2">
        {genres.map((genre) => (
          <View
            key={genre}
            className={
              isLight
                ? "bg-background/80 border border-border rounded-xs px-3 py-1"
                : "bg-white/10 border border-white/20 rounded-xs px-3 py-1"
            }
          >
            <Text
              className={`text-[13px] leading-[18px] font-medium ${isLight ? "text-foreground" : "text-white"}`}
            >
              {genre}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
