import { useCallback, useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useTimedNotice } from "@/lib/hooks/useTimedNotice";
import {
  BackupService,
  getBackupDirectoryPath,
  getLastBackupDate,
} from "@/services/BackupService";

type Action = "folder" | "export" | "import";

const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const BackupManager = () => {
  const [busy, setBusy] = useState<Action | null>(null);
  // A failure stays until the next try. A success and a cancelled picker are
  // said in the timed note instead, so the section never keeps an old line.
  const [error, setError] = useState<string | null>(null);
  const [backupDir, setBackupDir] = useState<string | null>(() =>
    getBackupDirectoryPath(),
  );
  const [lastBackup, setLastBackup] = useState<string | null>(() =>
    getLastBackupDate(),
  );
  const { notice, showNotice, clearNotice } = useTimedNotice();

  const run = useCallback(
    async (action: Action) => {
      setBusy(action);
      setError(null);
      clearNotice();
      if (action === "folder") {
        const path = await BackupService.pickBackupDirectory();
        setBusy(null);
        if (!path) {
          // Nothing failed: the user closed the picker. Plain text, gone in a few
          // seconds, instead of a red error that stays.
          showNotice("Folder selection cancelled.");
          return;
        }
        setBackupDir(path);
        showNotice(
          "Cue folder set. Automatic backups now go to backups/ inside it.",
          "success",
        );
        return;
      }
      const outcome =
        action === "export"
          ? await BackupService.exportBackup()
          : await BackupService.importBackup();
      if (outcome.ok) {
        if (action === "export") {
          setBackupDir(getBackupDirectoryPath());
          setLastBackup(getLastBackupDate());
        }
        showNotice(outcome.text, "success");
      } else if (outcome.cancelled) {
        // The user closed the picker. Say it plainly and let it clear.
        showNotice(outcome.text);
      } else {
        setError(outcome.text);
      }
      setBusy(null);
    },
    [clearNotice, showNotice],
  );

  return (
    <View className="px-5 py-4">
      <Text variant="headline" className="text-foreground mb-4">
        Backup & Restore
      </Text>
      <Text className="text-[13px] leading-[18px] text-muted-foreground mb-4">
        Back up your library, watch history, bookmarks, and settings to backups/
        inside your Cue folder, and restore them after a reinstall.
      </Text>

      <View className="bg-background/60 border border-border/40 rounded-md p-4 mb-4">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground mb-1">
          Automatic daily backup {backupDir ? "on" : "off"}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {backupDir
            ? `Folder: ${backupDir}`
            : "Pick your Cue folder to enable daily automatic backups."}
        </Text>
        {lastBackup && (
          <Text className="text-[13px] leading-[18px] text-muted-foreground mt-1">
            Last backed up: {formatDate(lastBackup)}
          </Text>
        )}
        <View className="mt-3">
          <Button
            variant="outline"
            className="border-border/50"
            loading={busy === "folder"}
            disabled={busy !== null}
            onPress={() => run("folder")}
          >
            <Text className="text-[15px] leading-[22px] font-medium text-foreground">
              {backupDir ? "Change folder" : "Choose Cue folder"}
            </Text>
          </Button>
        </View>
      </View>

      <View className="flex-row gap-3">
        <Button
          variant="outline"
          className="flex-1 border-border/50"
          loading={busy === "export"}
          disabled={busy !== null}
          onPress={() => run("export")}
        >
          <Text className="text-[15px] leading-[22px] font-medium text-foreground">
            Back up now
          </Text>
        </Button>
        <Button
          variant="outline"
          className="flex-1 border-border/50"
          loading={busy === "import"}
          disabled={busy !== null}
          onPress={() => run("import")}
        >
          <Text className="text-[15px] leading-[22px] font-medium text-foreground">
            Restore backup
          </Text>
        </Button>
      </View>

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
    </View>
  );
};

export default BackupManager;
