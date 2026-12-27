import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Check, Download, Play, Share2, Sparkles } from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useMemo, useState } from "react";
import { TouchableOpacity, useWindowDimensions, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useBottomInset } from "@/lib/safeArea";
import { mediaPath, shareMedia } from "@/lib/share";
import { useThemeColors } from "@/lib/useThemeColors";
import type { Movie, TvEpisode } from "@/types/movie";

interface EpisodeActionsSheetProps {
  /** The episode the sheet acts on. `null` closes the sheet. */
  episode: TvEpisode | null;
  watched: boolean;
  shareTitle?: string;
  /** Show details for the link preview. */
  shareMovie?: Movie;
  /** Plays the episode; the row's first action, repeated here. */
  onPlay?: () => void;
  onClose: () => void;
  onOpenSources?: () => void;
  onDownload?: () => void;
  onToggleWatched?: () => void;
}

// The episode actions that do not fit in the row: Play first (the row button),
// then download, pick another source, share, and mark watched or unwatched.
// The primary action is in its own group at the top, divided from the others.
export const EpisodeActionsSheet = forwardRef<
  BottomSheetModal,
  EpisodeActionsSheetProps
>(
  (
    {
      episode,
      watched,
      shareTitle,
      shareMovie,
      onPlay,
      onClose,
      onOpenSources,
      onDownload,
      onToggleWatched,
    },
    ref,
  ) => {
    const colors = useThemeColors();
    // The last row clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    const { height: windowHeight } = useWindowDimensions();
    // In the landscape player the sheet is short: two actions per row and the
    // taller snap point keep the actions and the episode details in view.
    const compact = windowHeight < 760;
    const snapPoints = useMemo(
      () => (windowHeight < 600 ? ["92%"] : ["72%", "92%"]),
      [windowHeight],
    );
    const [expanded, setExpanded] = useState(false);

    // A new episode starts with the short summary again.
    // biome-ignore lint/correctness/useExhaustiveDependencies: reset on episode change
    useEffect(() => {
      setExpanded(false);
    }, [episode?.id]);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior="close"
        />
      ),
      [],
    );

    // Run the action, then close the sheet.
    const run = (action?: () => void) => {
      if (!action) return;
      if (typeof ref === "object") ref?.current?.dismiss();
      onClose();
      action();
    };

    const actions = [
      onDownload
        ? {
            key: "download",
            label: "Download episode",
            icon: Download,
            onPress: () => run(onDownload),
          }
        : null,
      onOpenSources
        ? {
            key: "sources",
            label: "Choose another source",
            icon: Sparkles,
            onPress: () => run(onOpenSources),
          }
        : null,
      shareMovie && episode
        ? {
            key: "share",
            label: "Share this episode",
            icon: Share2,
            onPress: () =>
              run(() => {
                void shareMedia({
                  title:
                    shareTitle && episode
                      ? `${shareTitle} · S${episode.seasonNumber ?? ""}E${episode.episodeNumber}`
                      : "Cue",
                  path: mediaPath(
                    shareMovie.mediaType,
                    shareMovie.tmdbId,
                    episode.seasonNumber,
                    episode.episodeNumber,
                    shareMovie.title,
                  ),
                });
              }),
          }
        : null,
      onToggleWatched
        ? {
            key: "watched",
            label: watched ? "Mark as unwatched" : "Mark as watched",
            icon: Check,
            onPress: () => run(onToggleWatched),
          }
        : null,
    ].filter((action): action is NonNullable<typeof action> => action !== null);

    const overview = episode?.overview?.trim();
    const hasOtherActions = actions.length > 0;

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onDismiss={onClose}
      >
        <BottomSheetView style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 12,
            }}
          >
            {episode && (
              <>
                <Text className="text-[22px] leading-[28px] font-bold text-foreground">
                  Episode {episode.episodeNumber}
                </Text>
                <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1 mb-4">
                  {episode.name || `Episode ${episode.episodeNumber}`}
                </Text>
                {overview ? (
                  <View className="mb-2 rounded-md border border-border/60 bg-muted/40 p-3">
                    <Text
                      className="text-foreground text-[14px] leading-[20px]"
                      numberOfLines={expanded ? undefined : 3}
                    >
                      {overview}
                    </Text>
                    {overview.length > 160 && (
                      <TouchableOpacity
                        onPress={() => setExpanded((value) => !value)}
                        hitSlop={8}
                        className="mt-2 self-start"
                        accessibilityLabel={
                          expanded ? "Show less summary" : "Read more summary"
                        }
                      >
                        <Text className="text-primary text-[13px] leading-[18px] font-semibold">
                          {expanded ? "Show less" : "Read more"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : null}
              </>
            )}
          </BottomSheetScrollView>

          {(onPlay || hasOtherActions) && (
            <View className="border-t border-border/40 px-6 pt-3 gap-2">
              {onPlay ? (
                <TouchableOpacity
                  onPress={() => run(onPlay)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Play episode"
                  className="min-h-12 flex-row items-center gap-3 rounded-md border border-primary bg-primary px-4"
                >
                  <Icon
                    as={Play}
                    size={18}
                    className="text-primary-foreground fill-primary-foreground"
                  />
                  <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                    Play episode
                  </Text>
                </TouchableOpacity>
              ) : null}
              {onPlay && hasOtherActions ? (
                <View className="h-px bg-border/50 my-1" />
              ) : null}
              {compact ? (
                <View className="gap-2">
                  {actions
                    .reduce<(typeof actions)[]>(
                      (rows, _action, index, list) => {
                        if (index % 2 === 0)
                          rows.push(list.slice(index, index + 2));
                        return rows;
                      },
                      [],
                    )
                    .map((row) => (
                      <View
                        key={row.map((action) => action.key).join("-")}
                        className="flex-row gap-2"
                      >
                        {row.map((action) => (
                          <TouchableOpacity
                            key={action.key}
                            onPress={action.onPress}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel={action.label}
                            className="min-h-11 flex-1 flex-row items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3"
                          >
                            <Icon
                              as={action.icon}
                              size={16}
                              className="text-foreground"
                            />
                            <Text
                              numberOfLines={2}
                              className="flex-1 text-foreground text-[13px] leading-[16px] font-semibold"
                            >
                              {action.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                        {row.length === 1 ? <View className="flex-1" /> : null}
                      </View>
                    ))}
                </View>
              ) : (
                actions.map((action) => (
                  <TouchableOpacity
                    key={action.key}
                    onPress={action.onPress}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={action.label}
                    className="min-h-12 flex-row items-center gap-3 rounded-md border border-border/60 bg-muted/40 px-4"
                  >
                    <Icon
                      as={action.icon}
                      size={18}
                      className="text-foreground"
                    />
                    <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

EpisodeActionsSheet.displayName = "EpisodeActionsSheet";
