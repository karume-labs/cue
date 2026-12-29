import { View } from "react-native";
import { MediaProgress } from "@/components/core/MediaProgress";
import { Button } from "@/components/ui/Button";
import { SheetCloseButton } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import type { useAdvancedSearchSettingsState } from "@/features/advanced-search/components/AdvancedSearchSettingsState";
import { formatModelSize } from "@/features/advanced-search/model/manifest";

interface AdvancedSearchSettingsContentPart2Props {
  state: ReturnType<typeof useAdvancedSearchSettingsState>;
}

export const AdvancedSearchSettingsContentPart2 = ({
  state,
}: AdvancedSearchSettingsContentPart2Props) => {
  const { bytes, progress, setSheet, sheet, size, totalBytes, turnOff } = state;
  return (
    <>
      {sheet === "progress" && (
        <>
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Downloading Advanced search
          </Text>
          <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
            You can close this. The download carries on, and the row above keeps
            the count.
          </Text>
          <MediaProgress
            className="mt-4"
            progress={progress}
            state="downloading"
            detail={`${formatModelSize(bytes)} of ${formatModelSize(totalBytes || size)}`}
          />
          <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
            <Button
              variant="outline"
              className="flex-[1.5] rounded-md"
              onPress={() => setSheet(null)}
            >
              <Text>Close</Text>
            </Button>
            <Button
              variant="destructive"
              className="flex-1 rounded-md"
              onPress={() => setSheet("cancel")}
            >
              <Text>Cancel download</Text>
            </Button>
          </View>
        </>
      )}

      {sheet === "cancel" && (
        <>
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Cancel the download?
          </Text>
          <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
            The partial file is deleted, and Advanced search stays off.
          </Text>
          <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
            <Button
              variant="outline"
              className="flex-[1.5] rounded-md"
              onPress={() => setSheet("progress")}
            >
              <Text>Keep downloading</Text>
            </Button>
            <Button
              variant="destructive"
              className="flex-1 rounded-md"
              onPress={turnOff}
            >
              <Text>Cancel download</Text>
            </Button>
          </View>
          <SheetCloseButton className="mt-2" onPress={() => setSheet(null)} />
        </>
      )}

      {sheet === "off" && (
        <>
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Turn off Advanced search?
          </Text>
          <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
            The downloaded model is deleted from this device, and search goes
            back to names and keywords. Turning it on again means downloading it
            again.
          </Text>
          <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
            <Button
              variant="outline"
              className="flex-[1.5] rounded-md"
              onPress={() => setSheet("manage")}
            >
              <Text>Keep on</Text>
            </Button>
            <Button
              variant="destructive"
              className="flex-1 rounded-md"
              onPress={turnOff}
            >
              <Text>Turn off</Text>
            </Button>
          </View>
          <SheetCloseButton className="mt-2" onPress={() => setSheet(null)} />
        </>
      )}
    </>
  );
};
