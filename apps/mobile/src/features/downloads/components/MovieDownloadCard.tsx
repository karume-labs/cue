import { Download, Pause, Play, Trash2 } from "lucide-react-native";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  TouchableOpacity,
} from "react-native";
import { MediaInfo } from "@/components/core/MediaInfo";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { fileBaseName } from "@/features/media/services/packFiles";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import type { DownloadState } from "@/features/shared/store/types";
import { PRIMARY } from "@/lib/colors";
import { router } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import {
  episodeLabel,
  parseEpisodeFromName,
} from "@/services/torrents/structure";

interface MovieDownloadCardProps {
  download: DownloadState;
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
  onRemove?: (id: string) => void;
  onExport?: (id: string) => void;
  /** True while this download is being saved to the gallery. */
  exporting?: boolean;
  /** Marks the row a notification tap landed on. */
  highlighted?: boolean;
}

// One download row, built from the same shared pieces as every other media
// card: MediaInfo for poster / title / meta and MediaProgress for the bar.
// Poster and title always open the title's detail screen. A finished download
// gets a Play button next to Download and Delete.
const MovieDownloadCard = ({
  download,
  onPause,
  onResume,
  onRemove,
  onExport,
  exporting = false,
  highlighted = false,
}: MovieDownloadCardProps) => {
  const { id, movie, state, progress, speed } = download;
  // Removing a download deletes its file, so it asks first.
  const [confirmRemove, setConfirmRemove] = useState(false);
  // A soft flash of the card when a notification tap lands on it: the tint
  // fades in and out a few times, so the row is easy to spot without a hard
  // purple border that stays on screen.
  const flash = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!highlighted) {
      flash.setValue(0);
      return;
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(flash, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(flash, {
          toValue: 0,
          duration: 420,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 },
    );
    pulse.start();
    return () => {
      pulse.stop();
    };
  }, [highlighted, flash]);

  const isPaused = state === "paused";
  const isQueued = state === "queued";
  const isComplete = state === "complete";

  // A per-file download (one episode of a season pack) labels itself from the
  // file name - "S03E07" - instead of the whole pack's label.
  const label = useMemo(() => {
    if (download.torrentFileIndex != null && download.torrentFileName) {
      const parsed = parseEpisodeFromName(download.torrentFileName);
      if (parsed?.episode != null) {
        const s =
          parsed.season != null ? String(parsed.season).padStart(2, "0") : "??";
        return `S${s}E${String(parsed.episode).padStart(2, "0")}`;
      }
      return fileBaseName(download.torrentFileName);
    }
    return episodeLabel(download.movie.torrents?.[0]);
  }, [download.torrentFileIndex, download.torrentFileName, download.movie]);
  const showLabel = !!label && download.movie.torrents?.[0]?.kind !== "movie";

  const playLocal = () => {
    router.push({
      pathname: "/player/[type]/[id]",
      params: {
        type: movie.mediaType,
        id: movie.tmdbId,
        mode: "local",
        downloadId: id,
      },
    });
  };

  const iconButtonClass =
    "size-9 items-center justify-center rounded-md border";
  const primaryIconButtonClass =
    "h-10 min-w-12 items-center justify-center rounded-md border";
  const canToggle = isComplete || isPaused || state === "downloading";
  const handleCardPress = () => {
    if (isComplete) {
      playLocal();
      return;
    }
    if (isPaused) onResume?.(id);
    else if (state === "downloading") onPause?.(id);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      accessible={false}
      onPress={canToggle ? handleCardPress : undefined}
      disabled={!canToggle}
      className="bg-card/50 p-3 rounded-md border border-border/50 mb-3 overflow-hidden"
    >
      {highlighted && (
        <Animated.View
          pointerEvents="none"
          className="absolute inset-0 rounded-md bg-primary"
          style={{
            opacity: flash.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.14],
            }),
          }}
        />
      )}

      {isComplete ? (
        <MediaInfo
          movie={movie}
          label={showLabel ? label : undefined}
          trailing={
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
              {onExport && (
                <HelpTouchable
                  help={HELP.downloadSaveGallery}
                  onPress={() => onExport(id)}
                  disabled={exporting}
                  accessibilityLabel="Save to gallery"
                  accessibilityState={{
                    busy: exporting,
                    disabled: exporting,
                  }}
                  className={cn(
                    iconButtonClass,
                    "bg-primary/10 border-primary/20",
                  )}
                >
                  {exporting ? (
                    <ActivityIndicator size="small" color={PRIMARY} />
                  ) : (
                    <Icon as={Download} size={16} className="text-primary" />
                  )}
                </HelpTouchable>
              )}
              <TouchableOpacity
                onPress={playLocal}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Play ${movie.title} offline`}
                className="h-10 flex-row items-center gap-1.5 rounded-md bg-primary px-4"
              >
                <Icon
                  as={Play}
                  size={15}
                  className="text-primary-foreground fill-primary-foreground"
                />
                <Text className="text-primary-foreground text-[13px] leading-[18px] font-bold">
                  Play
                </Text>
              </TouchableOpacity>
            </>
          }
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

// Only the row whose download object changed re-renders on a progress tick.
export default memo(MovieDownloadCard);
