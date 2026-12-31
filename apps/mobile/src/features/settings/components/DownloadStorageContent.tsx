import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { FolderOpen } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import type { useDownloadStorageState } from "@/features/settings/components/DownloadStorageState";
import { SettingsRow } from "@/features/settings/components/SettingsRow";
import { MEDIA_DIR_NAME } from "@/services/storage-location";

interface DownloadStorageContentProps {
  state: ReturnType<typeof useDownloadStorageState>;
}

export const DownloadStorageContent = ({
  state,
}: DownloadStorageContentProps) => {
  const {
    busy,
    colors,
    cuePath,
    error,
    handleChooseFolder,
    isShared,
    locationLabel,
    notice,
    openSheet,
    renderBackdrop,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
  } = state;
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
              Downloads, moments, photos and backups stay in one folder on this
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
                  Downloads are in {MEDIA_DIR_NAME}/, moments in moments/,
                  photos in photos/, backups in backups/.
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
          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <SheetCloseButton
              className="flex-1"
              onPress={() => sheetRef.current?.dismiss()}
            />
            <Button
              className="flex-[1.5] min-h-12 rounded-md"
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
