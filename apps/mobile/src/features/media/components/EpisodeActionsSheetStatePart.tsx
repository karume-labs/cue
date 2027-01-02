import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { Check, Download, Share2, Sparkles } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { useCallback, useMemo } from "react";
import { useWindowDimensions } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { EpisodeActionsSheetProps } from "@/features/media/components/episode-actions-sheet-props";
import { SHORT_WINDOW_HEIGHT } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { mediaPath, shareMedia, shareMetaForMovie } from "@/lib/share";
import { useThemeColors } from "@/lib/use-theme-colors";

export const EpisodeActionsSheetStatePart = (
  props: EpisodeActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const {
    episode,
    watched,
    shareTitle,
    shareMovie,
    onClose,
    onOpenSources,
    onDownload,
    onToggleWatched,
  } = props;
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const { height: windowHeight } = useWindowDimensions();
  // In the landscape player the sheet is short: two actions per row and the
  // taller snap point keep the actions and the episode details in view.
  const compact = windowHeight < 760;
  const actionsInScroll = windowHeight < SHORT_WINDOW_HEIGHT;
  const snapPoints = useMemo(
    () => (windowHeight < SHORT_WINDOW_HEIGHT ? ["92%"] : ["60%", "85%"]),
    [windowHeight],
  );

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
                meta: shareMetaForMovie(
                  shareMovie,
                  episode.seasonNumber,
                  episode.episodeNumber,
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
  return {
    colors,
    sheetBottom,
    compact,
    actionsInScroll,
    snapPoints,
    renderBackdrop,
    run,
    actions,
    overview,
    hasOtherActions,
  };
};

export const useEpisodeActionsSheetStatePart = EpisodeActionsSheetStatePart;
