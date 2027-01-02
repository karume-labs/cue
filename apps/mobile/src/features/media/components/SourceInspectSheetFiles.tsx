import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { InspectFilesState } from "@/features/media/hooks/use-source-inspect";
import { formatSize } from "@/lib/format";

interface SourceInspectSheetFilesProps {
  files: InspectFilesState;
}

const MAX_FILES_SHOWN = 5;

const baseName = (path: string): string =>
  path.split("/").filter(Boolean).pop() ?? path;

export const SourceInspectSheetFiles = ({
  files,
}: SourceInspectSheetFilesProps) => (
  <View className="mt-4">
    <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-2">
      Files
    </Text>
    <View className="overflow-hidden rounded-md border border-border/70 bg-muted/60 px-3 py-2.5">
      {files.loading ? (
        <Text className="text-muted-foreground text-[13px] leading-[18px]">
          Reading files…
        </Text>
      ) : files.files.length === 0 ? (
        <Text className="text-muted-foreground text-[13px] leading-[18px]">
          {files.error ?? "No file list available."}
        </Text>
      ) : (
        <>
          {files.files.slice(0, MAX_FILES_SHOWN).map((file) => (
            <View
              key={`${file.index}-${file.path}`}
              className="flex-row items-center justify-between gap-3 py-1.5"
            >
              <Text
                numberOfLines={1}
                className="flex-1 text-foreground text-[13px] leading-[18px]"
              >
                {baseName(file.path)}
              </Text>
              <Text className="text-muted-foreground text-[13px] leading-[18px]">
                {formatSize(file.size)}
              </Text>
            </View>
          ))}
          {files.files.length > MAX_FILES_SHOWN && (
            <Text className="pt-1 text-[13px] leading-[18px] text-muted-foreground">
              +{files.files.length - MAX_FILES_SHOWN} more
            </Text>
          )}
        </>
      )}
    </View>
  </View>
);
