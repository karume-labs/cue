import { ChevronRight, EllipsisVertical } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Checkbox } from "@/components/ui/Checkbox";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { toast } from "@/features/shared/store/toast-store";
import { PRIMARY } from "@/lib/colors";
import type { MovieTorrent } from "@/types/movie";

export interface TorrentRowProps {
  torrent: MovieTorrent;
  mode: "stream" | "download";
  onSelect: (torrent: MovieTorrent, mode: "stream" | "download") => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggle?: (torrent: MovieTorrent) => void;
  onOpenSeason?: (torrent: MovieTorrent) => void;
  onMore?: (torrent: MovieTorrent) => void;
  recommended?: boolean;
  /** True in TV source lists: every row keeps the season chevron. */
  seasonAction?: boolean;
  indent?: boolean;
  /** True while this torrent's download is starting. */
  busy?: boolean;
}

export const TorrentRow = ({
  torrent,
  mode,
  onSelect,
  selectionMode,
  selected,
  onToggle,
  onOpenSeason,
  onMore,
  recommended = false,
  seasonAction = false,
  indent = false,
  busy = false,
}: TorrentRowProps) => {
  const seedsLabel =
    torrent.seeds > 0
      ? `${torrent.seeds} seeds`
      : torrent.seeds === 0
        ? "0 seeds"
        : "";
  const meta = [torrent.quality, torrent.size, seedsLabel]
    .filter(Boolean)
    .join(" • ");

  // The chevron opens a pack's episode list. It stays on every TV source row:
  // a season or series pack opens the list, any other row is disabled and its
  // tap says why, so the icon never disappears.
  const opensSeason =
    torrent.kind === "series" ||
    (torrent.kind === "season" && torrent.season != null);
  const seasonEnabled = opensSeason && !selectionMode;
  const seasonNumber = torrent.season ?? 1;

  return (
    <TouchableOpacity
      onPress={
        busy
          ? undefined
          : selectionMode
            ? () => onToggle?.(torrent)
            : () => onSelect(torrent, mode)
      }
      disabled={busy}
      activeOpacity={0.7}
      accessibilityLabel={
        recommended
          ? `${torrent.label ?? torrent.quality}, recommended source`
          : undefined
      }
      className={`flex-row items-center justify-between py-4 border-b border-border/40 ${indent ? "pl-4" : ""}`}
    >
      {selectionMode && (
        <View className="mr-3" pointerEvents="none">
          <Checkbox checked={!!selected} onCheckedChange={() => {}} />
        </View>
      )}
      <View className="flex-1 pr-3">
        <View className="flex-row items-center gap-2">
          <Text
            className={`flex-shrink text-[15px] leading-[22px] font-semibold ${indent ? "text-foreground/90" : "text-foreground"}`}
            numberOfLines={1}
          >
            {torrent.label}
          </Text>
          {recommended && (
            <View className="shrink-0 rounded-xs border border-primary/40 bg-primary/10 px-1.5 py-0.5">
              <Text className="text-[11px] leading-[14px] font-bold text-primary">
                Recommended
              </Text>
            </View>
          )}
        </View>
        {meta.length > 0 && (
          <Text
            className="text-muted-foreground text-[13px] leading-[18px] mt-0.5"
            numberOfLines={1}
          >
            {meta}
          </Text>
        )}
      </View>
      <View className="flex-row items-center gap-2">
        {busy && <ActivityIndicator size="small" color={PRIMARY} />}
        {seasonAction && onOpenSeason && (
          <HelpTouchable
            help={HELP.torrentSeason}
            onPress={() => {
              if (seasonEnabled) {
                onOpenSeason(torrent);
                return;
              }
              toast(
                selectionMode
                  ? "Selection is on. Tap Done, then open the season episodes."
                  : "This source is one episode. Only a season pack has an episode list.",
                "info",
              );
            }}
            activeOpacity={seasonEnabled ? 0.7 : 1}
            accessibilityRole="button"
            accessibilityLabel={
              seasonEnabled
                ? `View Season ${seasonNumber} episodes`
                : "View season episodes"
            }
            accessibilityState={{ disabled: !seasonEnabled }}
            className={`size-11 rounded-md border items-center justify-center ${
              seasonEnabled
                ? recommended
                  ? "bg-primary/10 border-primary/60"
                  : "bg-muted border-border/60"
                : "bg-muted/40 border-border/30"
            }`}
          >
            <Icon
              as={ChevronRight}
              size={18}
              className={
                seasonEnabled
                  ? recommended
                    ? "text-primary"
                    : "text-muted-foreground"
                  : "text-muted-foreground/40"
              }
            />
          </HelpTouchable>
        )}
        {onMore && (
          <TouchableOpacity
            onPress={() => onMore(torrent)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`More actions for ${torrent.label ?? torrent.quality}`}
            className="size-11 rounded-md border border-border/60 bg-muted items-center justify-center"
          >
            <Icon
              as={EllipsisVertical}
              size={18}
              className="text-muted-foreground"
            />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};
