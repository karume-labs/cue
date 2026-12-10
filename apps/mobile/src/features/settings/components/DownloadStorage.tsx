import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { ConfirmDialog } from "@/features/shared/components/ConfirmDialog";
import { useTimedNotice } from "@/lib/hooks/useTimedNotice";
import {
  getCueDirectoryPath,
  getDownloadsDirectory,
  getDownloadsStoragePath,
  getMediaDirectoryPath,
  MEDIA_DIR_NAME,
  setCueDirectory,
} from "@/services/StorageLocation";
import { moveDownloadsStorage } from "@/services/StorageMigration";
import TorrentDaemon from "~/modules/torrent-daemon";

const INTERNAL_LABEL = "App internal storage (deleted on uninstall)";

const DownloadStorage = () => {
  const [busy, setBusy] = useState(false);
  // A failure stays until the next try, so it is never missed. A success and a
  // cancelled picker are said in the timed note instead.
  const [error, setError] = useState<string | null>(null);
  const [moveDialog, setMoveDialog] = useState<{
    open: boolean;
    path: string;
    uri: string;
  }>({ open: false, path: "", uri: "" });
  const { notice, showNotice, clearNotice } = useTimedNotice();

  const cuePath = getCueDirectoryPath();
  const mediaPath = getMediaDirectoryPath();
  const locationLabel = mediaPath ?? INTERNAL_LABEL;
  const isShared = Boolean(mediaPath);

  const applyCue = async (path: string, uri: string) => {
    await setCueDirectory(path, uri);
    showNotice(
      `Cue folder set. Downloads go to ${MEDIA_DIR_NAME}/, backups to backups/.`,
      "success",
    );
  };

  const runMove = async (path: string, uri: string) => {
    try {
      await moveDownloadsStorage(path, uri);
      showNotice(
        "Downloads moved into the new Cue folder. They now survive uninstalls.",
        "success",
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not move downloads.",
      );
    }
  };

  const handleChooseFolder = async () => {
    setBusy(true);
    setError(null);
    clearNotice();
    try {
      const result = await TorrentDaemon.pickStorageDirectory();
      const path = result?.path;
      const uri = result?.uri ?? "";
      if (!path) {
        // Nothing failed: the user closed the picker. Say so in plain text and
        // let the line clear itself after a few seconds.
        showNotice("Folder selection cancelled.");
        return;
      }

      const currentPath = getDownloadsStoragePath();
      const oldDir = getDownloadsDirectory();
      const hasExisting =
        currentPath !== `${path}/${MEDIA_DIR_NAME}` &&
        oldDir.exists &&
        oldDir.list().length > 0;

      if (hasExisting) {
        setMoveDialog({ open: true, path, uri });
      } else {
        await applyCue(path, uri);
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not choose folder.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="px-5 py-4">
      <Text variant="headline" className="text-foreground mb-4">
        Cue Folder
      </Text>
      <Text className="text-[13px] leading-[18px] text-muted-foreground mb-2">
        Current location
      </Text>
      <View className="bg-muted/30 border border-border/50 rounded-xl px-4 py-3 mb-4">
        <Text
          className="text-[15px] leading-[22px] text-foreground"
          numberOfLines={2}
        >
          {cuePath ?? locationLabel}
        </Text>
        {cuePath && (
          <Text className="text-[13px] leading-[18px] text-primary mt-1">
            Downloads are stored in {MEDIA_DIR_NAME}/ and backups in backups/
            inside this folder.
          </Text>
        )}
        {isShared && !cuePath && (
          <Text className="text-[13px] leading-[18px] text-primary mt-1">
            Shared storage - downloads survive uninstalls.
          </Text>
        )}
        {!isShared && (
          <Text className="text-[13px] leading-[18px] text-destructive mt-1">
            Downloads here are deleted when the app is uninstalled. Choose a
            folder on shared storage to keep them.
          </Text>
        )}
      </View>

      <Button
        variant="outline"
        className="border-border/50"
        disabled={busy}
        onPress={handleChooseFolder}
      >
        <Text className="text-[15px] leading-[22px] font-medium text-foreground">
          {busy ? "Opening folder picker…" : "Choose Cue folder"}
        </Text>
      </Button>

      {notice && (
        <Text
          className={`mt-3 text-[15px] leading-[22px] ${notice.tone === "success" ? "text-primary" : "text-muted-foreground"}`}
        >
          {notice.text}
        </Text>
      )}

      {error && (
        <Text className="mt-3 text-[15px] leading-[22px] text-destructive">
          {error}
        </Text>
      )}

      <ConfirmDialog
        open={moveDialog.open}
        title="Move existing downloads?"
        message="Move your already-downloaded movies into the new Cue folder so they also survive uninstalls."
        actions={[
          {
            label: "Keep them where they are",
            variant: "destructive",
            onPress: () => {
              void applyCue(moveDialog.path, moveDialog.uri);
            },
          },
          {
            label: "Move",
            onPress: () => void runMove(moveDialog.path, moveDialog.uri),
          },
        ]}
        onOpenChange={(open) => setMoveDialog((prev) => ({ ...prev, open }))}
      />
    </View>
  );
};

export default DownloadStorage;
