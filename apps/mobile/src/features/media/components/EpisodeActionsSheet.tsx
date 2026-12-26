import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Check, Download, Share2, Sparkles } from "lucide-react-native";
import { forwardRef, useCallback, useEffect, useMemo, useState } from "react";
import { TouchableOpacity, View } from "react-native";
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
  onClose: () => void;
  onOpenSources?: () => void;
  onDownload?: () => void;
  onToggleWatched?: () => void;
}

// The episode actions that do not fit in the row: the same set everywhere an
// episode is listed (season list, player picker): read the full summary, share
// a link, pick another source, download, and mark watched or unwatched.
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
    const snapPoints = useMemo(() => ["58%", "90%"], []);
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
                  ),
                });
              }),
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
      onDownload
        ? {
            key: "download",
            label: "Download episode",
            icon: Download,
            onPress: () => run(onDownload),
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
        <BottomSheetScrollView
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: sheetBottom,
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
                <View className="mb-5 rounded-md border border-border/60 bg-muted/40 p-3">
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
          {actions.map((action) => (
            <TouchableOpacity
              key={action.key}
              onPress={action.onPress}
              activeOpacity={0.7}
              className="h-12 flex-row items-center gap-3 rounded-md border border-border/60 bg-muted/40 px-4 mb-2"
            >
              <Icon as={action.icon} size={18} className="text-foreground" />
              <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

EpisodeActionsSheet.displayName = "EpisodeActionsSheet";
