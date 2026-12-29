import { Bookmark, CheckCircle, Heart } from "lucide-react-native";
import { View } from "react-native";
import { MovieCardComponentContentPart2 } from "@/components/core/MovieCardComponentContentPart2";
import type { useMovieCardComponentState } from "@/components/core/MovieCardComponentState";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BACKGROUND } from "@/lib/colors";

interface MovieCardComponentContentPart3Props {
  state: ReturnType<typeof useMovieCardComponentState>;
}

export const MovieCardComponentContentPart3 = ({
  state,
}: MovieCardComponentContentPart3Props) => {
  const {
    handleToggleBookmark,
    handleToggleLike,
    hasTopLeftBadge,
    isBookmarked,
    isInProgress,
    isLiked,
    isWatched,
    movie,
    onRemove,
    progress,
    resumeInfo,
  } = state;
  return (
    <>
      {isWatched && (
        <View
          className={`absolute ${onRemove ? "top-14" : hasTopLeftBadge ? "top-12" : "top-2.5"} left-2.5 size-6 rounded-md bg-black/40 border border-border/20 items-center justify-center`}
        >
          <Icon
            as={CheckCircle}
            size={13}
            className="text-primary fill-primary"
          />
        </View>
      )}

      {/* Favorite - top right */}
      <HelpTouchable
        help={HELP.movieBookmark(isBookmarked)}
        accessibilityRole="button"
        onPress={handleToggleBookmark}
        activeOpacity={0.7}
        className={`absolute top-2.5 right-2.5 size-9 rounded-md items-center justify-center border ${isBookmarked ? "bg-primary/20 border-primary/40" : "bg-black/40 border-border/20"}`}
      >
        <Icon
          as={Bookmark}
          size={16}
          className={isBookmarked ? "text-primary fill-primary" : "text-white"}
        />
      </HelpTouchable>

      {/* Like - below the bookmark */}
      <HelpTouchable
        help={HELP.movieLike(isLiked)}
        accessibilityRole="button"
        onPress={handleToggleLike}
        activeOpacity={0.7}
        className={`absolute top-14 right-2.5 size-9 rounded-md items-center justify-center border ${isLiked ? "bg-primary/20 border-primary/40" : "bg-black/40 border-border/20"}`}
      >
        <Icon
          as={Heart}
          size={16}
          className={isLiked ? "text-primary fill-primary" : "text-white"}
        />
      </HelpTouchable>

      {/* Content */}
      <View className="px-3 pb-3 gap-1.5">
        {resumeInfo ? (
          <View className="self-start rounded-sm bg-black/55 px-1.5 py-0.5">
            <Text
              numberOfLines={1}
              className="text-white text-[11px] leading-[15px] font-semibold"
            >
              {resumeInfo}
            </Text>
          </View>
        ) : null}
        <Text
          className="text-white font-semibold text-[13px] leading-[18px]"
          style={{
            height: 36,
            // textShadow* are native-only style props, no class equivalent
            textShadowColor: BACKGROUND, // --color-background
            textShadowRadius: 8,
            textShadowOffset: { width: 0, height: 2 },
          }}
          numberOfLines={2}
        >
          {movie.title}
        </Text>

        <MovieCardComponentContentPart2 state={state} />

        {isInProgress && (
          <View className="h-0.5 bg-primary/20 rounded-md mt-0.5">
            <View
              className="h-full bg-primary rounded-md"
              style={{ width: `${progress}%` }}
            />
          </View>
        )}
      </View>
    </>
  );
};
