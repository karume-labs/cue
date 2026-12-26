import { Download, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import type { DownloadState } from "@/features/shared/store/types";
import { PRIMARY } from "@/lib/colors";
import { DownloadService } from "@/services/downloads/DownloadManager";
import { episodeLabel } from "@/services/torrents/structure";

interface StoredDownloadsCardProps {
  downloads: DownloadState[];
  onExport: (downloadId: string) => void;
  /** Download id whose file is being saved to the gallery. */
  exportingId?: string | null;
}

// "Stored on device": lists completed downloads with Save / Remove actions.
export const StoredDownloadsCard = ({
  downloads,
  onExport,
  exportingId,
}: StoredDownloadsCardProps) => {
  // A remove deletes the file, so it asks first.
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    label: string;
  } | null>(null);
  return (
    <View className="bg-card rounded-md border border-border p-4">
      <Text className="text-[15px] leading-[22px] font-bold text-foreground mb-4">
        Stored on device
      </Text>
      {downloads.map((download) => {
        const label =
          episodeLabel(download.movie.torrents?.[0]) ?? "Video file";
        return (
          <View
            key={download.id}
            className="flex-row items-center justify-between mb-3 last:mb-0"
          >
            <TouchableOpacity
              onPress={() => onExport(download.id)}
              disabled={exportingId === download.id}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Save ${label} to device`}
              className="flex-row items-center gap-3 flex-1"
            >
              <View className="size-10 rounded-md bg-primary/10 items-center justify-center">
                <Icon as={Download} size={16} className="text-primary" />
              </View>
              <View className="flex-1">
                <Text
                  className="text-[15px] leading-[22px] font-medium text-foreground"
                  numberOfLines={1}
                >
                  {label}
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                  {download.localSubtitlePath
                    ? "With subtitles"
                    : "No subtitles"}
                </Text>
              </View>
            </TouchableOpacity>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => onExport(download.id)}
                disabled={exportingId === download.id}
                accessibilityRole="button"
                accessibilityLabel="Save to device"
                accessibilityState={{
                  busy: exportingId === download.id,
                  disabled: exportingId === download.id,
                }}
                className="min-w-12 flex-row items-center justify-center gap-1.5 bg-primary/10 px-3 py-2 rounded-md"
              >
                {exportingId === download.id ? (
                  <ActivityIndicator size="small" color={PRIMARY} />
                ) : (
                  <>
                    <Icon as={Download} size={14} className="text-primary" />
                    <Text className="text-primary text-[13px] leading-[18px] font-bold">
                      Save
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setPendingRemove({ id: download.id, label })}
                className="flex-row items-center gap-1.5 bg-destructive/10 px-3 py-2 rounded-md"
              >
                <Icon as={Trash2} size={14} className="text-destructive" />
                <Text className="text-destructive text-[13px] leading-[18px] font-bold">
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      <ConfirmSheet
        open={pendingRemove != null}
        title="Remove download"
        message={`Delete the file for "${pendingRemove?.label ?? ""}" from this device? This cannot be undone.`}
        actions={[
          { label: "Cancel", variant: "outline", onPress: () => {} },
          {
            label: "Delete",
            variant: "destructive",
            onPress: () => {
              if (pendingRemove) {
                DownloadService.cancelDownload(pendingRemove.id);
              }
            },
          },
        ]}
        onOpenChange={(open) => {
          if (!open) setPendingRemove(null);
        }}
      />
    </View>
  );
};
