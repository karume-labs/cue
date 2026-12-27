import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { FolderOpen } from "lucide-react-native";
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
  getCueDirectoryPath,
  getMediaDirectoryPath,
  MEDIA_DIR_NAME,
  setCueDirectory,
} from "@/services/StorageLocation";
import TorrentDaemon from "~/modules/torrent-daemon";

const INTERNAL_LABEL = "App internal storage (deleted on uninstall)";

const DownloadStorage = () => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useMemo(() => ["55%"], []);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cuePath, setCuePath] = useState<string | null>(
    () => getCueDirectoryPath() ?? null,
  );
  // A failure stays until the next try, so it is never missed. A success and a
  // cancelled picker are said in the timed note instead.
  const [error, setError] = useState<string | null>(null);
  const { notice, showNotice, clearNotice } = useTimedNotice();

  const mediaPath = getMediaDirectoryPath();
  const locationLabel = mediaPath ?? INTERNAL_LABEL;
  const isShared = Boolean(mediaPath);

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
    setCuePath(getCueDirectoryPath() ?? null);
    setError(null);
    clearNotice();
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const handleChooseFolder = async () => {
    setBusy(true);
    setError(null);
    clearNotice();
    try {
      const result = await TorrentDaemon.pickStorageDirectory();
      const path = result?.path;
      if (!path) {
        // Nothing failed: the user closed the picker. Say so in plain text and
        // let the line clear itself after a few seconds.
        showNotice("Folder selection cancelled.");
        return;
      }
      await setCueDirectory(path);
      setCuePath(getCueDirectoryPath() ?? path);
      showNotice(
        "Cue folder set. media/, clips/, photos/ and backups/ are ready.",
        "success",
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not choose folder.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <SettingsRow
        icon={FolderOpen}
        title="Cue Folder"
        subtitle={cuePath ?? locationLabel}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel="Cue folder"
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
              Cue Folder
            </Text>
            <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
              Downloads, clips, photos and backups stay in one folder on this
              device. A folder on shared storage survives an uninstall.
            </Text>

            <Text className="mt-4 mb-2 text-[13px] leading-[18px] text-muted-foreground">
              Current location
            </Text>
            <View className="bg-muted/30 border border-border/60 rounded-md p-4">
              <Text
                className="text-[15px] leading-[22px] text-foreground"
                numberOfLines={2}
              >
                {cuePath ?? locationLabel}
              </Text>
              {cuePath && (
                <Text className="text-[13px] leading-[18px] text-primary mt-1">
                  Downloads are in {MEDIA_DIR_NAME}/, clips in clips/, photos in
                  photos/, backups in backups/.
                </Text>
              )}
              {isShared && !cuePath && (
                <Text className="text-[13px] leading-[18px] text-primary mt-1">
                  Shared storage - downloads survive uninstalls.
                </Text>
              )}
              {!isShared && (
                <Text className="text-[13px] leading-[18px] text-destructive mt-1">
                  Downloads here are deleted when the app is uninstalled. Choose
                  a folder on shared storage to keep them.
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
          <View className="border-t border-border/40 px-6 pt-3">
            <Button
              className="min-h-12 rounded-md"
              loading={busy}
              disabled={busy}
              onPress={handleChooseFolder}
            >
              <Text>Choose Cue folder</Text>
            </Button>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

export default DownloadStorage;
