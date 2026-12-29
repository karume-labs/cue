import { View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { useAdvancedSearchSettingsState } from "@/features/advanced-search/components/AdvancedSearchSettingsState";
import { formatModelSize } from "@/features/advanced-search/model/manifest";
import { modelBytesOnDisk } from "@/features/advanced-search/model/paths";

interface AdvancedSearchSettingsContentPart3Props {
  state: ReturnType<typeof useAdvancedSearchSettingsState>;
}

export const AdvancedSearchSettingsContentPart3 = ({
  state,
}: AdvancedSearchSettingsContentPart3Props) => {
  const {
    indexedCount,
    indexing,
    lastError,
    rebuild,
    setSheet,
    sheet,
    sizeLabel,
    startDownload,
    status,
  } = state;
  return (
    <>
      {sheet === "manage" && (
        <>
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            Advanced search
          </Text>
          <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
            Cue searches by meaning as well as names and keywords. The model is
            on this device and works offline.
          </Text>

          <View className="mt-4 rounded-md border border-border/60 bg-muted/30 p-4">
            <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
              {indexing ? "Building the index" : "Ready · works offline"}
            </Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
              {formatModelSize(modelBytesOnDisk())} on this device ·{" "}
              {indexedCount} titles indexed
            </Text>
          </View>

          <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
            <Button
              variant="outline"
              className="flex-1 rounded-md"
              onPress={() => setSheet(null)}
            >
              <Text>Close</Text>
            </Button>
            <Button
              className="flex-[1.5] rounded-md"
              loading={indexing}
              disabled={indexing}
              onPress={rebuild}
            >
              <Text>Rebuild index</Text>
            </Button>
          </View>
          <View className="my-3 h-px bg-border/50" />
          <Button
            variant="destructive"
            className="rounded-md"
            onPress={() => setSheet("off")}
          >
            <Text>Turn off Advanced search</Text>
          </Button>
        </>
      )}

      {sheet === "intro" && (
        <>
          <Text className="text-[22px] leading-[28px] font-bold text-foreground">
            {status === "DOWNLOAD_FAILED"
              ? "Retry Advanced search"
              : "Turn on Advanced search"}
          </Text>
          {status === "DOWNLOAD_FAILED" && lastError ? (
            <Text className="mt-2 text-[15px] leading-[22px] text-destructive/80">
              {lastError}
            </Text>
          ) : null}
          <Text className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
            It needs a one-time download of {sizeLabel}. After that it works
            offline, and nothing you type leaves this phone.
          </Text>
          <View className="mt-5 flex-row items-stretch gap-3 border-t border-border/40 pt-4">
            <Button
              variant="outline"
              className="flex-1 rounded-md"
              onPress={() => setSheet(null)}
            >
              <Text>Cancel</Text>
            </Button>
            <Button className="flex-[1.5] rounded-md" onPress={startDownload}>
              <Text>
                {status === "DOWNLOAD_FAILED" ? "Try again" : "Download"}
              </Text>
            </Button>
          </View>
        </>
      )}
    </>
  );
};
