import { Download, FilePlay, Play, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { downloadFileLabel } from "@/features/downloads/download-file";
import { playLocalDownload } from "@/features/media/services/pick-source/route-builder";
import { pickFileToPlay } from "@/features/player/lib/play-file-from-device";
import { ConfirmSheet } from "@/features/shared/components/ConfirmSheet";
import type { DownloadState } from "@/features/shared/store/types";
import { PRIMARY } from "@/lib/colors";
import { DownloadService } from "@/services/downloads/download-manager";

interface StoredDownloadsCardProps {
  downloads: DownloadState[];
  onExport: (downloadId: string) => void;
  /** Download id whose file is being saved to the gallery. */
  exportingId?: string | null;
}

// "Stored on device": lists completed downloads with Play / Remove / Save
// actions, plus a file picker for a video kept elsewhere on the phone.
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
        const label = downloadFileLabel(download) ?? "Video file";
        return (
          <View
            key={download.id}
            className="flex-row items-center justify-between mb-3 last:mb-0"
          >
            <TouchableOpacity
              onPress={() => playLocalDownload(download)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Play ${label} from this device`}
              className="flex-row items-center gap-3 flex-1"
            >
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
              <View className="size-10 rounded-md bg-primary items-center justify-center">
                <Icon
                  as={Play}
                  size={16}
                  className="text-primary-foreground fill-primary-foreground"
                />
              </View>
            </TouchableOpacity>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => setPendingRemove({ id: download.id, label })}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${label}`}
                className="size-10 items-center justify-center rounded-md border border-primary/20 bg-primary/10"
              >
                <Icon as={Trash2} size={16} className="text-primary/70" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onExport(download.id)}
                disabled={exportingId === download.id}
                accessibilityRole="button"
                accessibilityLabel="Save to device"
                accessibilityState={{
                  busy: exportingId === download.id,
                  disabled: exportingId === download.id,
                }}
                className="min-h-11 min-w-12 flex-row items-center justify-center gap-1.5 bg-primary/10 px-4 py-2.5 rounded-md"
              >
                {exportingId === download.id ? (
                  <ActivityIndicator size="small" color={PRIMARY} />
                ) : (
                  <>
                    <Text className="text-primary text-[13px] leading-[18px] font-bold">
                      Save
                    </Text>
                    <Icon as={Download} size={14} className="text-primary" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      <TouchableOpacity
        onPress={() => void pickFileToPlay()}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Import and play a file from this device"
        className="mt-4 flex-row items-center justify-center gap-2 rounded-md border border-border/60 bg-muted/40 py-2.5"
      >
        <Text className="text-foreground text-[13px] leading-[18px] font-semibold">
          Import and play a file
        </Text>
        <Icon as={FilePlay} size={15} className="text-primary" />
      </TouchableOpacity>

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
