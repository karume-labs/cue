import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { HardDrive } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { SettingsRow } from "@/features/settings/components/SettingsRow";
import type { useStorageManagerState } from "@/features/settings/components/StorageManagerState";

interface StorageManagerContentProps {
  state: ReturnType<typeof useStorageManagerState>;
}

export const StorageManagerContent = ({
  state,
}: StorageManagerContentProps) => {
  const {
    colors,
    openSheet,
    openStorageScreen,
    otherUsedGB,
    renderBackdrop,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    storageInfo,
    subtitle,
    totalMoviesSizeGB,
  } = state;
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
          <View className="flex-row items-stretch gap-3 border-t border-border/40 px-6 pt-3">
            <SheetCloseButton
              className="flex-1"
              onPress={() => sheetRef.current?.dismiss()}
            />
            <Button
              className="flex-[1.5] min-h-12 rounded-md"
              onPress={openStorageScreen}
            >
              <Text>Manage storage</Text>
            </Button>
          </View>
        </View>
      </BottomSheetModal>
    </View>
  );
};
