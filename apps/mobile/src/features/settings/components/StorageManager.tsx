import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { HardDrive } from "lucide-react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import SettingsRow from "@/features/settings/components/SettingsRow";
import { useSettings } from "@/features/settings/contexts/SettingsContext";
import { selectCompletedDownloadsSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { router } from "@/lib/navigation";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";

const GB = 1024 * 1024 * 1024;

const StorageManager = () => {
  const { storageInfo } = useSettings();
  const completedSignature = useAppStore(selectCompletedDownloadsSignature);
  const sheetRef = useRef<BottomSheetModal>(null);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const snapPoints = useMemo(() => ["55%"], []);
  const [sheetOpen, setSheetOpen] = useState(false);

  const { totalMoviesSizeGB, downloadedCount } = useMemo(() => {
    void completedSignature;
    const completed = Object.values(useAppStore.getState().downloads).filter(
      (d) => d.state === "complete",
    );
    const bytes = completed.reduce((acc, d) => acc + (d.totalBytes ?? 0), 0);
    return { totalMoviesSizeGB: bytes / GB, downloadedCount: completed.length };
    // completedSignature changes only when a download completes or is removed.
  }, [completedSignature]);
  const otherUsedGB = Math.max(0, storageInfo.usedGB - totalMoviesSizeGB);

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
    setSheetOpen(true);
    sheetRef.current?.present();
  };

  const openStorageScreen = () => {
    setSheetOpen(false);
    sheetRef.current?.dismiss();
    router.push("/(tabs)/settings/storage");
  };

  const subtitle = `${downloadedCount} ${downloadedCount === 1 ? "download" : "downloads"} · ${storageInfo.usedGB.toFixed(1)} GB of ${storageInfo.totalGB.toFixed(1)} GB used`;

  return (
    <View>
      <SettingsRow
        icon={HardDrive}
        title="Storage"
        subtitle={subtitle}
        expanded={sheetOpen}
        onPress={openSheet}
        accessibilityLabel="Storage"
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
              Storage
            </Text>
            <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
              Clear cached data and see downloads by title.
            </Text>

            <View className="mt-4 rounded-md border border-border/60 bg-muted/30 p-4">
              <View className="flex-row justify-between mb-2">
                <Text className="text-[15px] leading-[22px] text-muted-foreground">
                  Device Storage
                </Text>
                <Text className="text-[15px] leading-[22px] font-medium text-foreground">
                  {storageInfo.usedGB.toFixed(1)}GB of{" "}
                  {storageInfo.totalGB.toFixed(1)}GB used
                </Text>
              </View>
              <View className="h-3 w-full bg-muted rounded-md overflow-hidden flex-row">
                <View
                  style={{
                    width: `${(otherUsedGB / storageInfo.totalGB) * 100}%`,
                  }}
                  className="h-full bg-secondary"
                />
                <View
                  style={{
                    width: `${(totalMoviesSizeGB / storageInfo.totalGB) * 100}%`,
                  }}
                  className="h-full bg-primary"
                />
              </View>
              <View className="flex-row items-center mt-2 gap-4">
                <View className="flex-row items-center gap-1.5">
                  <View className="size-2 rounded-md bg-primary" />
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Downloads ({totalMoviesSizeGB.toFixed(1)}GB)
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <View className="size-2 rounded-md bg-secondary" />
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">
                    Other Apps ({otherUsedGB.toFixed(1)}GB)
                  </Text>
                </View>
              </View>
            </View>
          </BottomSheetScrollView>
          <View className="border-t border-border/40 px-6 pt-3">
            <Button className="min-h-12 rounded-md" onPress={openStorageScreen}>
              <Text>Manage storage</Text>
            </Button>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};

export default StorageManager;
