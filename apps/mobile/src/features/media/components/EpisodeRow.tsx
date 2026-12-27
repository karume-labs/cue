import { Calendar, Check, EllipsisVertical, Play } from "lucide-react-native";
import { memo } from "react";
import { ActivityIndicator, Image, TouchableOpacity, View } from "react-native";
import { RatingBadge } from "@/components/core/RatingBadge";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { PRIMARY } from "@/lib/colors";
import type { TvEpisode } from "@/types/movie";

interface EpisodeRowProps {
  episode: TvEpisode;
  /** Show a spinner on the play button while this episode resolves a source. */
  loading?: boolean;
  /** Show a spinner while the episode download resolves its source. */
  downloading?: boolean;
  /** 0–100 watch progress, shows a thin bar under the row. */
  progress?: number;
  onPlay: () => void;
  /** Opens the sheet with the other actions (source, download, share). */
  onMore?: () => void;
  /** One tap marks this episode watched, or not watched again. */
  onToggleWatched?: () => void;
  /** True when the episode is finished or was marked watched by hand. */
  watched?: boolean;
  /** True while the air date is in the future: the episode cannot play. */
  notAired?: boolean;
}

// The row keeps one action (play) so the episode text keeps its width. The
// other actions live in the "more" sheet.
export const EpisodeRow = memo(
  ({
    episode,
    loading,
    downloading,
    progress,
    onPlay,
    onMore,
    onToggleWatched,
    watched,
    notAired,
  }: EpisodeRowProps) => (
    <View>
      <View className="flex-row gap-3 py-3 border-b border-border/40">
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={notAired ? undefined : onPlay}
          disabled={loading || notAired}
          accessibilityRole="button"
          accessibilityLabel={
            notAired
              ? `Episode ${episode.episodeNumber} has not aired yet`
              : `Play episode ${episode.episodeNumber}`
          }
          className="flex-1 flex-row gap-3"
        >
          <View className="size-24">
            {episode.stillUrl ? (
              <Image
                source={{ uri: episode.stillUrl }}
                className="size-24 rounded-md bg-muted"
                resizeMode="cover"
              />
            ) : (
              <View className="size-24 rounded-md bg-muted items-center justify-center">
                <Text className="text-muted-foreground text-[22px] leading-[28px] font-bold">
                  {episode.episodeNumber}
                </Text>
              </View>
            )}
            {/* Episode number on the thumbnail so a long list is easy to scan. */}
            <View className="absolute top-1 left-1 rounded-md bg-black/75 px-1.5 py-0.5">
              <Text className="text-white text-[13px] leading-[18px] font-bold">
                E{episode.episodeNumber}
              </Text>
            </View>
          </View>

          <View className="flex-1 justify-center">
            <Text className="text-foreground font-bold text-[15px] leading-[22px]">
              {episode.name || `Episode ${episode.episodeNumber}`}
            </Text>
            <View className="flex-row items-center gap-2 mt-1 flex-wrap">
              <RatingBadge rating={episode.rating} />
              {episode.airDate && (
                <View className="flex-row items-center gap-1">
                  <Icon
                    as={Calendar}
                    size={11}
                    className="text-muted-foreground"
                  />
                  <Text className="text-muted-foreground text-[13px] leading-[18px]">
                    {episode.airDate}
                  </Text>
                </View>
              )}
              {notAired && (
                <View className="flex-row items-center gap-1">
                  <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold">
                    Not aired yet
                  </Text>
                </View>
              )}
              {watched && (
                <View
                  className="flex-row items-center gap-1"
                  accessible
                  accessibilityLabel="Watched"
                >
                  <Icon as={Check} size={12} className="text-primary" />
                  <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                    Watched
                  </Text>
                </View>
              )}
            </View>
            {episode.overview ? (
              <Text
                className="text-muted-foreground text-[13px] leading-[18px] mt-1"
                numberOfLines={2}
              >
                {episode.overview}
              </Text>
            ) : null}
            {downloading && (
              <View className="flex-row items-center gap-1.5 mt-1">
                <ActivityIndicator size="small" color={PRIMARY} />
                <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                  Finding source…
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View className="items-center justify-center gap-2">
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

      {progress != null && progress > 0 && (
        <View className="h-0.5 bg-primary/20 overflow-hidden">
          <View
            className="h-full bg-primary rounded-md"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </View>
      )}
    </View>
  ),
);

EpisodeRow.displayName = "EpisodeRow";
