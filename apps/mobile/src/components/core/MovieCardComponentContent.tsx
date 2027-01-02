import { LinearGradient } from "expo-linear-gradient";
import { X } from "lucide-react-native";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { MovieCardComponentContentPart3 } from "@/components/core/MovieCardComponentContentPart3";
import type { useMovieCardComponentState } from "@/components/core/MovieCardComponentState";
import { Icon } from "@/components/ui/Icon";
import { CueBadge, NewEpisodeBadge } from "@/features/cues/CueBadge";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BACKGROUND } from "@/lib/colors";

interface MovieCardComponentContentProps {
  state: ReturnType<typeof useMovieCardComponentState>;
}

export const MovieCardComponentContent = ({
  state,
}: MovieCardComponentContentProps) => {
  const {
    coverUri,
    hasTopLeftBadge,
    isCue,
    movie,
    newEpisode,
    onRemove,
    openDetail,
    openPickMenu,
    setCardWidth,
  } = state;
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={openDetail}
      onLongPress={() => openPickMenu(movie, Boolean(isCue))}
      delayLongPress={400}
      className="w-full"
    >
      <View
        className="w-full aspect-2/3 rounded-md overflow-hidden justify-end bg-muted"
        onLayout={(event) => {
          const nextWidth = event.nativeEvent.layout.width;
          setCardWidth((current) =>
            current === nextWidth ? current : nextWidth,
          );
        }}
      >
        <Image
          source={coverUri ? { uri: coverUri } : undefined}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
        {hasTopLeftBadge && (
          <View
            className={`absolute ${onRemove ? "top-12" : "top-2.5"} left-2.5 z-10 flex-row flex-wrap gap-1 max-w-[80%]`}
          >
            {isCue && <CueBadge />}
            {newEpisode && <NewEpisodeBadge />}
          </View>
        )}
        {onRemove && (
          <HelpTouchable
            help={HELP.continueRemove}
            onPress={(event) => {
              event.stopPropagation?.();
              onRemove();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${movie.title} from Continue Watching`}
            className="absolute top-2.5 left-2.5 z-20 size-9 rounded-md items-center justify-center border bg-black/40 border-border/20"
          >
            <Icon as={X} size={16} className="text-white" />
          </HelpTouchable>
        )}
        {/* Gradient scrim - must use native LinearGradient, so raw hex values needed */}
        <LinearGradient
          colors={["transparent", `${BACKGROUND}CC`, BACKGROUND]}
          locations={[0, 0.5, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "60%",
          }}
        />

        {/* Watched badge */}
        <MovieCardComponentContentPart3 state={state} />
      </View>
    </TouchableOpacity>
  );
};
