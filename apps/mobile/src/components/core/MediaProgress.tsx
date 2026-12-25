import type { ReactNode } from "react";
import { View } from "react-native";
import { MediaInfo } from "@/components/core/MediaInfo";
import { Text } from "@/components/ui/text";
import { etaSeconds, formatEta, formatSize, formatSpeed } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Movie } from "@/types/movie";

export type MediaProgressState =
  | "queued"
  | "downloading"
  | "paused"
  | "complete";

interface MediaProgressProps {
  /** 0 to 1. */
  progress: number;
  state?: MediaProgressState;
  /** Bytes per second, shown on the right while downloading. */
  speed?: number;
  /** Total bytes, used for the time left and the size line. */
  totalBytes?: number;
  /** Pass the title to show the poster and title above the bar. */
  movie?: Movie;
  /** Episode or file label under the title. */
  mediaLabel?: string;
  /** Action buttons shown to the right of the title row. */
  actions?: ReactNode;
  /** Small line under the bar, e.g. "Keeps going if you close this". */
  note?: string;
  /** Overrides the downloaded / total size line under the bar. */
  detail?: string;
  className?: string;
}

const STATE_LABEL: Record<MediaProgressState, string> = {
  queued: "Queued",
  downloading: "Downloading",
  paused: "Paused",
  complete: "Complete",
};

// One progress block for the whole app: downloads, app updates, and the
// advanced search model. Every use has the same layout:
//   row 1  percent + time left (left)   speed or state (right)
//   row 2  filled bar
//   row 3  note (left)                  size or detail (right)
// When a title is passed, the poster and title sit above the bar and open the
// detail screen on tap.
export const MediaProgress = ({
  progress,
  state = "downloading",
  speed = 0,
  totalBytes,
  movie,
  mediaLabel,
  actions,
  note,
  detail,
  className,
}: MediaProgressProps) => {
  const clamped = Math.min(1, Math.max(0, progress));
  const percent = Math.round(clamped * 100);
  const isDownloading = state === "downloading";
  const eta = isDownloading ? etaSeconds(clamped, totalBytes, speed) : null;
  const etaText = eta != null ? formatEta(eta) : "";
  const leftLine = `${percent}%${etaText ? ` · ${etaText}` : ""}`;
  const rightLine =
    isDownloading && speed > 0 ? formatSpeed(speed) : STATE_LABEL[state];
  const detailText =
    detail ??
    (totalBytes && totalBytes > 0
      ? `${formatSize(totalBytes * clamped)} of ${formatSize(totalBytes)}`
      : "");
  const showFooter = Boolean(note || detailText);

  return (
    <View className={className}>
      {movie ? (
        <View className="mb-3">
          <MediaInfo movie={movie} label={mediaLabel} trailing={actions} />
        </View>
      ) : null}

      <View className="flex-row items-center justify-between mb-1.5">
        <Text className="text-[13px] leading-[18px] font-semibold text-foreground">
          {leftLine}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground font-medium">
          {rightLine}
        </Text>
      </View>

      <View className="h-1.5 w-full bg-muted rounded-md overflow-hidden">
        <View
          className={cn(
            "h-full rounded-md",
            state === "paused" ? "bg-muted-foreground/50" : "bg-primary",
          )}
          style={{ width: `${clamped * 100}%` }}
        />
      </View>

      {showFooter ? (
        <View className="flex-row items-center justify-between mt-1.5">
          <Text
            numberOfLines={1}
            className="flex-1 text-[13px] leading-[18px] text-muted-foreground"
          >
            {note ?? ""}
          </Text>
          {detailText ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground ml-2">
              {detailText}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};
