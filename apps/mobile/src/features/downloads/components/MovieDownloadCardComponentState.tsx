import { useState } from "react";
import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { downloadFileLabel } from "@/features/downloads/download-file";
import { playLocalDownload } from "@/features/media/services/pick-source/route-builder";
import type { DownloadState } from "@/features/shared/store/types";

export interface MovieDownloadCardProps {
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
export interface MovieDownloadCardComponentProps {
  progress?: boolean;
}

// The row shown while the download list reloads after a pull-to-refresh. It
// has the card's own box, poster and text lines and, for a download still in
// progress, the progress line and bar.
export const DownloadCardSkeleton = ({
  progress = false,
}: MovieDownloadCardComponentProps) => (
  <View className="bg-card/50 p-3 rounded-md border border-border/50 mb-3">
    <View className="flex-row items-start gap-3">
      <Skeleton className="h-24 w-16 rounded-md" />
      <View className="flex-1 gap-2">
        <Skeleton className="h-5 w-3/4 rounded-md" />
        <Skeleton className="h-[18px] w-1/2 rounded-md" />
      </View>
    </View>
    {progress && (
      <>
        <View className="flex-row items-center justify-between mt-3 mb-1.5">
          <Skeleton className="h-[18px] w-16 rounded-md" />
          <Skeleton className="h-[18px] w-14 rounded-md" />
        </View>
        <Skeleton className="h-1.5 w-full rounded-md" />
      </>
    )}
  </View>
);

export const MovieDownloadCardComponentState = ({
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

  const isPaused = state === "paused";
  const isQueued = state === "queued";
  const isComplete = state === "complete";

  // A per-file download (one episode of a season pack) labels itself from the
  // file name - "S03E07" - instead of the whole pack's label.
  const label = downloadFileLabel(download);
  const showLabel = !!label && download.movie.torrents?.[0]?.kind !== "movie";

  const playLocal = () => playLocalDownload(download);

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
  return {
    canToggle,
    confirmRemove,
    download,
    exporting,
    handleCardPress,
    highlighted,
    iconButtonClass,
    id,
    isComplete,
    isPaused,
    isQueued,
    label,
    movie,
    onExport,
    onPause,
    onRemove,
    onResume,
    playLocal,
    primaryIconButtonClass,
    progress,
    setConfirmRemove,
    showLabel,
    speed,
  };
};

export const useMovieDownloadCardComponentState =
  MovieDownloadCardComponentState;
