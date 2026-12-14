import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Check, Download, Sparkles } from "lucide-react-native";
import { forwardRef, useCallback, useMemo } from "react";
import { TouchableOpacity } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
import type { TvEpisode } from "@/types/movie";

interface EpisodeActionsSheetProps {
  /** The episode the sheet acts on. `null` closes the sheet. */
  episode: TvEpisode | null;
  watched: boolean;
  onClose: () => void;
  onOpenSources?: () => void;
  onDownload?: () => void;
  onToggleWatched?: () => void;
}

// The episode actions that do not fit in the row. The row keeps the play
// button, so the episode title and summary get the width.
//
// The list opens the sheet with `present()` from the press handler, the same
// way every other sheet in the app opens. Opening it from an effect on the
// episode prop left it closed when the list re-rendered in the same frame.
export const EpisodeActionsSheet = forwardRef<
  BottomSheetModal,
  EpisodeActionsSheetProps
>(
  (
    { episode, watched, onClose, onOpenSources, onDownload, onToggleWatched },
    ref,
  ) => {
    const colors = useThemeColors();
    // The last row clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    const snapPoints = useMemo(() => ["40%"], []);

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
      onOpenSources && {
        key: "sources",
        label: "Choose another source",
        icon: Sparkles,
        onPress: () => run(onOpenSources),
      },
      onDownload && {
        key: "download",
        label: "Download episode",
        icon: Download,
        onPress: () => run(onDownload),
      },
      onToggleWatched && {
        key: "watched",
        label: watched ? "Mark as unwatched" : "Mark as watched",
        icon: Check,
        onPress: () => run(onToggleWatched),
      },
    ].filter(
      (action): action is NonNullable<typeof action> => action !== undefined,
    );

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
        <BottomSheetView
          style={{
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
              <Text
                className="text-muted-foreground text-[13px] leading-[18px] mt-1 mb-6"
                numberOfLines={2}
              >
                {episode.name || `Episode ${episode.episodeNumber}`}
              </Text>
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
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

EpisodeActionsSheet.displayName = "EpisodeActionsSheet";
