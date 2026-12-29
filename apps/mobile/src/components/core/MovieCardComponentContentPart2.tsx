import { CheckCircle, Download, Play } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";
import type { useMovieCardComponentState } from "@/components/core/MovieCardComponentState";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PRIMARY } from "@/lib/colors";

interface MovieCardComponentContentPart2Props {
  state: ReturnType<typeof useMovieCardComponentState>;
}

export const MovieCardComponentContentPart2 = ({
  state,
}: MovieCardComponentContentPart2Props) => {
  const {
    colors,
    downloadProgress,
    handleDownload,
    handleWatch,
    isBusyDownloading,
    isInProgress,
    isOffline,
    isResolving,
    movie,
    releaseYear,
    resumeTarget,
    showRuntime,
  } = state;
  return (
    <>
      <View className="flex-row items-center gap-2">
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 text-white/80 text-[13px] leading-[18px] font-medium"
        >
          {releaseYear}
          {showRuntime && (
            <>
              {releaseYear ? (
                <Text className="text-white/40 text-[13px] leading-[18px]">
                  {" • "}
                </Text>
              ) : null}
              <Text className="text-foreground/80 text-[13px] leading-[18px] font-medium">
                {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
              </Text>
            </>
          )}
        </Text>
        <RatingBadge rating={movie.rating} />
      </View>

      {/* Quick actions: icon only, so narrow cards never cut a label. */}
      <View className="flex-row gap-2 mt-0.5">
        {isBusyDownloading ? (
          <View
            accessible
            accessibilityLabel={`Downloading ${Math.round((downloadProgress ?? 0) * 100)}%`}
            className="h-9 flex-1 flex-row items-center justify-center bg-muted rounded-md"
          >
            <ActivityIndicator size="small" color={PRIMARY} />
          </View>
        ) : (
          <HelpTouchable
            help={HELP.movieDownload(isOffline)}
            onPress={handleDownload}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={isOffline ? "Saved" : "Download"}
            className="h-9 flex-1 items-center justify-center bg-muted rounded-md"
          >
            <Icon
              as={isOffline ? CheckCircle : Download}
              size={16}
              className={
                isOffline ? "text-primary fill-primary" : "text-foreground"
              }
            />
          </HelpTouchable>
        )}
        <HelpTouchable
          help={HELP.movieWatch({
            isResolving,
            isOffline,
            isResume: Boolean(
              (resumeTarget && movie.mediaType === "tv") || isInProgress,
            ),
          })}
          onPress={handleWatch}
          disabled={isResolving}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            isResolving
              ? "Loading"
              : isOffline
                ? "Play"
                : (resumeTarget && movie.mediaType === "tv") || isInProgress
                  ? "Resume"
                  : "Watch"
          }
          className="h-9 flex-[1.5] items-center justify-center bg-primary rounded-md"
        >
          {isResolving ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Icon
              as={Play}
              size={16}
              className="text-primary-foreground fill-primary-foreground"
            />
          )}
        </HelpTouchable>
      </View>
    </>
  );
};
