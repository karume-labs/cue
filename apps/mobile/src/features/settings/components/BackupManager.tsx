import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { HardDriveDownload } from "lucide-react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import SettingsRow from "@/features/settings/components/SettingsRow";
import { useTimedNotice } from "@/lib/hooks/useTimedNotice";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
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
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useMemo(() => ["65%"], []);
  const [sheetOpen, setSheetOpen] = useState(false);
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

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const openSheet = () => {
    setBackupDir(getBackupDirectoryPath());
    setLastBackup(getLastBackupDate());
    setError(null);
    clearNotice();
    setSheetOpen(true);
    sheetRef.current?.present();
  };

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

  const subtitle = backupDir
    ? lastBackup
      ? `Automatic backup on · Last backed up ${formatDate(lastBackup)}`
      : "Automatic backup on · No backup yet"
    : "Automatic backup off · Choose your Cue folder";

  return (
    <View>
      <SettingsRow
        icon={HardDriveDownload}
        title="Backup & Restore"
        subtitle={subtitle}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel="Backup and restore"
      />

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onChange={(index) => setSheetOpen(index >= 0)}
        onDismiss={() => setSheetOpen(false)}
      >
        <View style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            <Text className="text-[22px] leading-[28px] font-bold text-foreground">
              Backup & Restore
            </Text>
            <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
              Back up your library, watch history, bookmarks, and settings to
              backups/ inside your Cue folder, and restore them after a
              reinstall.
            </Text>

            <View className="mt-4 bg-muted/30 border border-border/60 rounded-md p-4">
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
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3 gap-3">
            <View className="flex-row items-stretch gap-3">
              <Button
                variant="outline"
                className="flex-1 border-border/50"
                loading={busy === "import"}
                disabled={busy !== null}
                onPress={() => run("import")}
              >
                <Text>Restore backup</Text>
              </Button>
              <Button
                className="flex-[1.5]"
                loading={busy === "export"}
                disabled={busy !== null}
                onPress={() => run("export")}
              >
                <Text>Back up now</Text>
              </Button>
            </View>
            <Button
              variant="outline"
              className="border-border/50"
              loading={busy === "folder"}
              disabled={busy !== null}
              onPress={() => run("folder")}
            >
              <Text>{backupDir ? "Change folder" : "Choose Cue folder"}</Text>
            </Button>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

export default BackupManager;
