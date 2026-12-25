import { ChevronRight } from "lucide-react-native";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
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
  indent = false,
  busy = false,
}: TorrentRowProps) => {
  const meta = [
    torrent.quality,
    torrent.size,
    torrent.seeds ? `${torrent.seeds} seeds` : "",
  ]
    .filter(Boolean)
    .join(" • ");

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
      className={`flex-row items-center justify-between py-4 border-b border-border/40 ${indent ? "pl-4" : ""}`}
    >
      {selectionMode && (
        <View className="mr-3" pointerEvents="none">
          <Checkbox checked={!!selected} onCheckedChange={() => {}} />
        </View>
      )}
      <View className="flex-1 pr-3">
        <Text
          className={`text-[15px] leading-[22px] font-semibold ${indent ? "text-foreground/90" : "text-foreground"}`}
          numberOfLines={1}
        >
          {torrent.label}
        </Text>
        {meta.length > 0 && (
          <Text
            className="text-muted-foreground text-[13px] leading-[18px] mt-0.5"
            numberOfLines={1}
          >
            {meta}
          </Text>
        )}
      </View>
      {busy && <ActivityIndicator size="small" color={PRIMARY} />}
      {!selectionMode &&
        onOpenSeason &&
        torrent.kind === "season" &&
        torrent.season != null && (
          <HelpTouchable
            help={HELP.torrentSeason}
            onPress={() => onOpenSeason(torrent)}
            activeOpacity={0.7}
            accessibilityLabel={`View Season ${torrent.season} episodes`}
            className="size-11 rounded-md bg-muted border border-border/60 items-center justify-center"
          >
            <Icon
              as={ChevronRight}
              size={18}
              className="text-muted-foreground"
            />
          </HelpTouchable>
        )}
    </TouchableOpacity>
  );
};
