import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { HardDriveDownload } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import type { useBackupManagerState } from "@/features/settings/components/BackupManagerState";
import { formatDate } from "@/features/settings/components/BackupManagerState";
import { SettingsRow } from "@/features/settings/components/SettingsRow";

interface BackupManagerContentProps {
  state: ReturnType<typeof useBackupManagerState>;
}

export const BackupManagerContent = ({ state }: BackupManagerContentProps) => {
  const {
    backupDir,
    busy,
    colors,
    error,
    lastBackup,
    notice,
    openSheet,
    renderBackdrop,
    run,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    subtitle,
  } = state;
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
            <SheetCloseButton onPress={() => sheetRef.current?.dismiss()} />
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
