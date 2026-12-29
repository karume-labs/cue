import { Calendar, Check, EllipsisVertical, Play } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { EpisodeRowContentPart2 } from "@/features/media/components/EpisodeRowContentPart2";
import type { useEpisodeRowState } from "@/features/media/components/use-episode-row-state";
import { PulseFlash } from "@/features/shared/components/PulseFlash";
import { PRIMARY } from "@/lib/colors";

interface EpisodeRowContentProps {
  state: ReturnType<typeof useEpisodeRowState>;
}

export const EpisodeRowContent = ({ state }: EpisodeRowContentProps) => {
  const {
    downloading,
    episode,
    highlighted,
    loading,
    notAired,
    onFlashEnd,
    onMore,
    onPlay,
    onToggleWatched,
    progress,
    watched,
  } = state;
  return (
    <View>
      {highlighted && (
        <PulseFlash
          className="absolute inset-0 bg-primary"
          onEnd={onFlashEnd}
        />
      )}
      <View className="flex-row gap-3 py-3 border-b border-border/40">
        <EpisodeRowContentPart2 state={state} />

        <View className="items-center justify-start gap-2">
          <HelpTouchable
            help={HELP.episodePlay(Boolean(notAired))}
            onPress={notAired ? undefined : onPlay}
            disabled={loading || notAired}
            activeOpacity={0.7}
            accessibilityLabel={
              notAired
                ? `Episode ${episode.episodeNumber} has not aired yet`
                : `Play episode ${episode.episodeNumber}`
            }
            className={`size-11 rounded-md items-center justify-center ${notAired ? "bg-muted" : "bg-primary/10"}`}
          >
            {loading ? (
              <ActivityIndicator size="small" color={PRIMARY} />
            ) : notAired ? (
              <Icon as={Calendar} size={18} className="text-muted-foreground" />
            ) : (
              <Icon as={Play} size={18} className="text-primary fill-primary" />
            )}
          </HelpTouchable>
          {onToggleWatched && (
            <HelpTouchable
              help={HELP.episodeWatched(Boolean(watched))}
              onPress={onToggleWatched}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                watched
                  ? `Mark episode ${episode.episodeNumber} as unwatched`
                  : `Mark episode ${episode.episodeNumber} as watched`
              }
              accessibilityState={{ checked: Boolean(watched) }}
              className={`size-10 rounded-md border items-center justify-center ${
                watched
                  ? "bg-primary/15 border-primary"
                  : "bg-muted border-border/60"
              }`}
            >
              <Icon
                as={Check}
                size={17}
                className={watched ? "text-primary" : "text-muted-foreground"}
              />
            </HelpTouchable>
          )}
          {onMore && (
            <HelpTouchable
              help={HELP.episodeMore}
              onPress={onMore}
              disabled={downloading}
              activeOpacity={0.7}
              accessibilityLabel={`More actions for episode ${episode.episodeNumber}`}
              className="size-10 rounded-md bg-muted border border-border/60 items-center justify-center"
            >
              {downloading ? (
                <ActivityIndicator size="small" color={PRIMARY} />
              ) : (
                <Icon
                  as={EllipsisVertical}
                  size={18}
                  className="text-muted-foreground"
                />
              )}
            </HelpTouchable>
          )}
        </View>
      </View>

      {/* A watched episode shows its tick, so a full bar adds nothing. */}
      {!watched && progress != null && progress > 0 && (
        <View className="h-0.5 bg-primary/20 overflow-hidden">
          <View
            className="h-full bg-primary rounded-md"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </View>
      )}
    </View>
  );
};
