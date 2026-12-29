import { Pause, Play, Trash2 } from "lucide-react-native";
import { TouchableOpacity } from "react-native";
import { MediaInfo } from "@/components/core/MediaInfo";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/Icon";
import { MovieDownloadCardComponentContentPart2 } from "@/features/downloads/components/MovieDownloadCardComponentContentPart2";
import type { useMovieDownloadCardComponentState } from "@/features/downloads/components/MovieDownloadCardComponentState";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import { PulseFlash } from "@/features/shared/components/PulseFlash";
import { cn } from "@/lib/utils";

interface MovieDownloadCardComponentContentProps {
  state: ReturnType<typeof useMovieDownloadCardComponentState>;
}

export const MovieDownloadCardComponentContent = ({
  state,
}: MovieDownloadCardComponentContentProps) => {
  const {
    canToggle,
    confirmRemove,
    download,
    handleCardPress,
    highlighted,
    iconButtonClass,
    id,
    isComplete,
    isPaused,
    isQueued,
    label,
    movie,
    onPause,
    onRemove,
    onResume,
    primaryIconButtonClass,
    progress,
    setConfirmRemove,
    showLabel,
    speed,
  } = state;
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      accessible={false}
      onPress={canToggle ? handleCardPress : undefined}
      disabled={!canToggle}
      className="bg-card/50 p-3 rounded-md border border-border/50 mb-3 overflow-hidden"
    >
      {highlighted && (
        <PulseFlash className="absolute inset-0 rounded-md bg-primary" />
      )}

      {isComplete ? (
        <MediaInfo
          movie={movie}
          label={showLabel ? label : undefined}
          trailing=<MovieDownloadCardComponentContentPart2 state={state} />
        />
      ) : (
        <MediaProgress
          movie={movie}
          mediaLabel={showLabel ? label : undefined}
          progress={progress}
          state={isQueued ? "queued" : isPaused ? "paused" : "downloading"}
          speed={speed}
          totalBytes={download.totalBytes}
          actions={
            <>
              <HelpTouchable
                help={HELP.downloadRemove}
                onPress={() => setConfirmRemove(true)}
                accessibilityRole="button"
                accessibilityLabel="Remove this download"
                className={cn(
                  iconButtonClass,
                  "bg-primary/10 border-primary/20",
                )}
              >
                <Icon as={Trash2} size={16} className="text-primary/70" />
              </HelpTouchable>
              <HelpTouchable
                help={HELP.downloadPauseResume(isPaused)}
                onPress={() => (isPaused ? onResume?.(id) : onPause?.(id))}
                accessibilityRole="button"
                accessibilityLabel={
                  isPaused ? "Resume download" : "Pause download"
                }
                className={cn(
                  primaryIconButtonClass,
                  "bg-background border-border/50",
                )}
              >
                <Icon
                  as={isPaused ? Play : Pause}
                  size={17}
                  className={cn(
                    isPaused ? "text-primary fill-primary" : "text-foreground",
                  )}
                />
              </HelpTouchable>
            </>
          }
        />
      )}

      {confirmRemove && (
        <ConfirmSheet
          open
          title="Remove download"
          message={`Delete the file for "${label || movie.title}" from this device? This cannot be undone.`}
          actions={[
            { label: "Cancel", variant: "outline", onPress: () => {} },
            {
              label: "Delete",
              variant: "destructive",
              onPress: () => onRemove?.(id),
            },
          ]}
          onOpenChange={(open) => {
            if (!open) setConfirmRemove(false);
          }}
        />
      )}
    </TouchableOpacity>
  );
};
