import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { FolderOpen } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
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
    colors,
    cuePath,
    error,
    isShared,
    locationLabel,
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
              Cue picks one folder on this device for downloads, moments, photos
              and backups. A folder on shared storage survives an uninstall.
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
                <Text className="text-[13px] leading-[18px] text-muted-foreground mt-1">
                  Cue uses app storage while files access is not allowed.
                  Downloads here are deleted when the app is uninstalled.
                </Text>
              )}
            </View>

            {error && (
              <Text className="mt-3 text-[15px] leading-[22px] text-destructive">
                {error}
              </Text>
            )}
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3">
            <SheetCloseButton onPress={() => sheetRef.current?.dismiss()} />
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
