import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { InspectFilesState } from "@/features/media/hooks/use-source-inspect";
import type { SourceHealth } from "@/features/media/services/pick-source/source-health";
import { formatSize } from "@/lib/format";
import type { SourceDetails } from "@/services/torrents/source-details";
import type { MovieTorrent } from "@/types/movie";

interface SourceInspectSheetFactsProps {
  torrent: MovieTorrent;
  health: SourceHealth;
  details: SourceDetails;
  files: InspectFilesState;
  loadingDetails: boolean;
}

interface FactRowProps {
  label: string;
  value: string;
}

const FactRow = ({ label, value }: FactRowProps) => (
  <View className="flex-row items-center justify-between gap-4 py-2.5 border-b border-border/40">
    <Text className="text-muted-foreground text-[13px] leading-[18px]">
      {label}
    </Text>
    <Text
      numberOfLines={1}
      className="flex-1 text-right text-foreground text-[13px] leading-[18px] font-semibold"
    >
      {value}
    </Text>
  </View>
);

const formatAdded = (unix?: number): string | undefined => {
  if (!unix || !Number.isFinite(unix)) return undefined;
  const date = new Date(unix * 1000);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
};

const filesValue = (
  torrent: MovieTorrent,
  files: InspectFilesState,
): string => {
  if (files.loading) {
    return torrent.fileCount ? String(torrent.fileCount) : "Reading…";
  }
  if (files.error) {
    return torrent.fileCount ? String(torrent.fileCount) : "Unavailable";
  }
  if (files.total <= 0)
    return torrent.fileCount ? String(torrent.fileCount) : "—";
  return files.videos > 0 && files.videos !== files.total
    ? `${files.total} · ${files.videos} video`
    : String(files.total);
};

export const SourceInspectSheetFacts = ({
  torrent,
  health,
  details,
  files,
  loadingDetails,
}: SourceInspectSheetFactsProps) => {
  const rows: { label: string; value: string }[] = [
    { label: "Health", value: `${health.label} · ${health.score}` },
    { label: "Seeds", value: String(torrent.seeds ?? 0) },
    { label: "Peers", value: String(torrent.peers ?? 0) },
    { label: "Files", value: filesValue(torrent, files) },
    {
      label: "Size",
      value:
        torrent.size ||
        (files.totalBytes > 0 ? formatSize(files.totalBytes) : "—"),
    },
    { label: "Quality", value: torrent.quality || "—" },
  ];
  const uploader = details.uploader;
  if (uploader) rows.push({ label: "Uploader", value: uploader });
  if (details.trusted != null) {
    rows.push({ label: "Trusted", value: details.trusted ? "Yes" : "No" });
  }
  if (details.downloads != null) {
    rows.push({ label: "Downloads", value: String(details.downloads) });
  }
  if (details.commentCount != null) {
    rows.push({ label: "Comments", value: String(details.commentCount) });
  }
  const added = formatAdded(details.addedAt);
  if (added) rows.push({ label: "Added", value: added });

  return (
    <View className="mt-4 overflow-hidden rounded-md border border-border/70 bg-muted/60 px-3">
      {rows.map((row, index) => (
        <View
          key={row.label}
          className={index === rows.length - 1 ? "border-b-0" : ""}
        >
          <FactRow label={row.label} value={row.value} />
        </View>
      ))}
      {loadingDetails && (
        <Text className="py-2 text-[11px] leading-[14px] text-muted-foreground">
          Loading details…
        </Text>
      )}
    </View>
  );
};
